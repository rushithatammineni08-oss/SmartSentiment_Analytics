
from flask import Blueprint, jsonify, request
from datetime import datetime, timezone
from bson import ObjectId
from bson.errors import InvalidId

from backend.config import analyses_collection

history_bp = Blueprint("history", __name__)

SENTIMENTS = ["Positive", "Negative", "Neutral"]


def serialize_record(record):
    created_at = record.get("created_at")
    verified_at = record.get("verified_at")

    return {
        "analysis_id": str(record["_id"]),
        "text": record.get("text", ""),
        "sentiment": record.get("sentiment", ""),
        "actual_sentiment": record.get("actual_sentiment"),
        "scores": record.get("scores", {}),
        "verified_at": verified_at.isoformat() if verified_at else None,
        "created_at": created_at.isoformat() if created_at else None
    }


def calculate_metrics(records):
    matrix = {
        actual: {predicted: 0 for predicted in SENTIMENTS}
        for actual in SENTIMENTS
    }

    for record in records:
        actual = record.get("actual_sentiment")
        predicted = record.get("sentiment")

        if actual in SENTIMENTS and predicted in SENTIMENTS:
            matrix[actual][predicted] += 1

    total = sum(
        matrix[actual][predicted]
        for actual in SENTIMENTS
        for predicted in SENTIMENTS
    )

    correct = sum(matrix[label][label] for label in SENTIMENTS)
    accuracy = correct / total if total else 0

    class_metrics = {}

    for label in SENTIMENTS:
        true_positive = matrix[label][label]

        false_positive = sum(
            matrix[actual][label]
            for actual in SENTIMENTS
            if actual != label
        )

        false_negative = sum(
            matrix[label][predicted]
            for predicted in SENTIMENTS
            if predicted != label
        )

        precision = (
            true_positive / (true_positive + false_positive)
            if true_positive + false_positive else 0
        )

        recall = (
            true_positive / (true_positive + false_negative)
            if true_positive + false_negative else 0
        )

        f1 = (
            2 * precision * recall / (precision + recall)
            if precision + recall else 0
        )

        class_metrics[label] = {
            "precision": round(precision * 100, 2),
            "recall": round(recall * 100, 2),
            "f1_score": round(f1 * 100, 2),
            "support": sum(matrix[label].values())
        }

    macro_precision = sum(
        class_metrics[label]["precision"] for label in SENTIMENTS
    ) / 3

    macro_recall = sum(
        class_metrics[label]["recall"] for label in SENTIMENTS
    ) / 3

    macro_f1 = sum(
        class_metrics[label]["f1_score"] for label in SENTIMENTS
    ) / 3

    return {
        "labels": SENTIMENTS,
        "matrix": [
            [matrix[actual][predicted] for predicted in SENTIMENTS]
            for actual in SENTIMENTS
        ],
        "matrix_by_label": matrix,
        "total_verified": total,
        "correct_predictions": correct,
        "incorrect_predictions": total - correct,
        "accuracy": round(accuracy * 100, 2),
        "macro_precision": round(macro_precision, 2),
        "macro_recall": round(macro_recall, 2),
        "macro_f1_score": round(macro_f1, 2),
        "class_metrics": class_metrics
    }


@history_bp.route("/history", methods=["GET"])
def get_analysis_history():
    try:
        limit = request.args.get("limit", default=50, type=int)

        if limit < 1 or limit > 100:
            return jsonify({
                "success": False,
                "message": "Limit must be between 1 and 100."
            }), 400

        records = analyses_collection.find().sort(
            "created_at", -1
        ).limit(limit)

        history = [serialize_record(record) for record in records]

        return jsonify({
            "success": True,
            "total": len(history),
            "data": history
        }), 200

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


@history_bp.route("/evaluation/records", methods=["GET"])
def get_evaluation_records():
    try:
        limit = request.args.get("limit", default=100, type=int)

        if limit < 1 or limit > 500:
            return jsonify({
                "success": False,
                "message": "Limit must be between 1 and 500."
            }), 400

        records = analyses_collection.find().sort(
            "created_at", -1
        ).limit(limit)

        data = [serialize_record(record) for record in records]

        total_records = analyses_collection.count_documents({})
        verified_records = analyses_collection.count_documents({
            "actual_sentiment": {"$in": SENTIMENTS}
        })

        return jsonify({
            "success": True,
            "data": data,
            "total_records": total_records,
            "verified_records": verified_records,
            "unverified_records": total_records - verified_records
        }), 200

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


@history_bp.route("/evaluation/verify/<record_id>", methods=["PATCH"])
def verify_record(record_id):
    try:
        data = request.get_json(silent=True) or {}
        actual_sentiment = data.get("actual_sentiment")

        if actual_sentiment not in SENTIMENTS:
            return jsonify({
                "success": False,
                "message": "Actual sentiment must be Positive, Negative, or Neutral."
            }), 400

        try:
            object_id = ObjectId(record_id)
        except (InvalidId, TypeError):
            return jsonify({
                "success": False,
                "message": "Invalid record ID."
            }), 400

        result = analyses_collection.update_one(
            {"_id": object_id},
            {
                "$set": {
                    "actual_sentiment": actual_sentiment,
                    "verified_at": datetime.now(timezone.utc)
                }
            }
        )

        if result.matched_count == 0:
            return jsonify({
                "success": False,
                "message": "Analysis record not found."
            }), 404

        return jsonify({
            "success": True,
            "message": "Actual sentiment saved successfully.",
            "analysis_id": record_id,
            "actual_sentiment": actual_sentiment
        }), 200

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


@history_bp.route("/evaluation/metrics", methods=["GET"])
def get_evaluation_metrics():
    try:
        verified_records = list(
            analyses_collection.find({
                "actual_sentiment": {"$in": SENTIMENTS},
                "sentiment": {"$in": SENTIMENTS}
            })
        )

        total_records = analyses_collection.count_documents({})

        metrics = calculate_metrics(verified_records)

        return jsonify({
            "success": True,
            "data": {
                **metrics,
                "total_database_records": total_records,
                "unverified_records": total_records - len(verified_records)
            }
        }), 200

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500
