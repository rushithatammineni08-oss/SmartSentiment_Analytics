
from flask import Blueprint, request, jsonify, Response, send_file
from datetime import datetime, timezone
from bson import ObjectId
from bson.errors import InvalidId
import pandas as pd
import csv
import io

from backend.services.sentiment_service import sentiment_service
from backend.services.pdf_service import generate_batch_pdf
from backend.config import batch_analyses_collection

batch_bp = Blueprint("batch", __name__)


# 1. CSV Batch Sentiment Analysis
@batch_bp.route("/batch-analyze", methods=["POST"])
def batch_analyze():
    try:
        if "file" not in request.files:
            return jsonify({
                "success": False,
                "message": "Please upload a CSV file."
            }), 400

        file = request.files["file"]

        if not file.filename or not file.filename.lower().endswith(".csv"):
            return jsonify({
                "success": False,
                "message": "Only CSV files are supported."
            }), 400

        text_column = request.form.get("text_column", "text")
        df = pd.read_csv(file, encoding="utf-8-sig")

        if text_column not in df.columns:
            return jsonify({
                "success": False,
                "message": f"Column '{text_column}' was not found."
            }), 400

        if len(df) > 1000:
            return jsonify({
                "success": False,
                "message": "Maximum 1000 rows allowed per upload."
            }), 400

        results = []

        for index, value in df[text_column].items():
            if pd.isna(value) or not str(value).strip():
                continue

            result = sentiment_service.analyze_sentiment(str(value))

            results.append({
                "row": int(index) + 1,
                **result
            })

        if not results:
            return jsonify({
                "success": False,
                "message": "No valid text entries found."
            }), 400

        positive = sum(
            item["sentiment"] == "Positive" for item in results
        )
        negative = sum(
            item["sentiment"] == "Negative" for item in results
        )
        neutral = sum(
            item["sentiment"] == "Neutral" for item in results
        )

        document = {
            "filename": file.filename,
            "text_column": text_column,
            "total_rows": len(df),
            "analyzed_count": len(results),
            "positive": positive,
            "negative": negative,
            "neutral": neutral,
            "results": results,
            "created_at": datetime.now(timezone.utc)
        }

        inserted = batch_analyses_collection.insert_one(document)

        return jsonify({
            "success": True,
            "batch_id": str(inserted.inserted_id),
            "data": {
                "filename": file.filename,
                "total_rows": len(df),
                "analyzed_count": len(results),
                "positive": positive,
                "negative": negative,
                "neutral": neutral,
                "results": results
            }
        }), 200

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


# 2. Batch Analysis History
@batch_bp.route("/batch-history", methods=["GET"])
def get_batch_history():
    try:
        batches = batch_analyses_collection.find().sort(
            "created_at", -1
        ).limit(100)

        history = []

        for batch in batches:
            history.append({
                "batch_id": str(batch["_id"]),
                "filename": batch.get("filename", ""),
                "total_rows": batch.get("total_rows", 0),
                "analyzed_count": batch.get("analyzed_count", 0),
                "positive": batch.get("positive", 0),
                "negative": batch.get("negative", 0),
                "neutral": batch.get("neutral", 0),
                "created_at": (
                    batch["created_at"].isoformat()
                    if batch.get("created_at")
                    else None
                )
            })

        return jsonify({
            "success": True,
            "total_batches": len(history),
            "data": history
        }), 200

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


# 3. Export Batch Results as CSV
@batch_bp.route("/batch-export/<batch_id>", methods=["GET"])
def export_batch_csv(batch_id):
    try:
        try:
            object_id = ObjectId(batch_id)
        except InvalidId:
            return jsonify({
                "success": False,
                "message": "Invalid batch ID."
            }), 400

        batch = batch_analyses_collection.find_one({
            "_id": object_id
        })

        if not batch:
            return jsonify({
                "success": False,
                "message": "Batch analysis not found."
            }), 404

        output = io.StringIO()
        writer = csv.writer(output)

        writer.writerow([
            "Row", "Text", "Sentiment",
            "Positive Score", "Negative Score",
            "Neutral Score", "Compound Score"
        ])

        for item in batch.get("results", []):
            scores = item.get("scores", {})

            writer.writerow([
                item.get("row", ""),
                item.get("text", ""),
                item.get("sentiment", ""),
                scores.get("positive", 0),
                scores.get("negative", 0),
                scores.get("neutral", 0),
                scores.get("compound", 0)
            ])

        return Response(
            "\ufeff" + output.getvalue(),
            mimetype="text/csv",
            headers={
                "Content-Disposition":
                    f'attachment; filename="sentiment_report_{batch_id}.csv"'
            }
        )

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


# 4. Generate Batch PDF Report
@batch_bp.route("/batch-pdf/<batch_id>", methods=["GET"])
def export_batch_pdf(batch_id):
    try:
        try:
            object_id = ObjectId(batch_id)
        except InvalidId:
            return jsonify({
                "success": False,
                "message": "Invalid batch ID."
            }), 400

        batch = batch_analyses_collection.find_one({
            "_id": object_id
        })

        if not batch:
            return jsonify({
                "success": False,
                "message": "Batch analysis not found."
            }), 404

        pdf_buffer = generate_batch_pdf(batch)

        return send_file(
            pdf_buffer,
            mimetype="application/pdf",
            as_attachment=True,
            download_name=f"sentiment_report_{batch_id}.pdf"
        )

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500
