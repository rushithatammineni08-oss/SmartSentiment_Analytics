
from flask import Blueprint, jsonify
from backend.config import analyses_collection

dashboard_bp = Blueprint("dashboard", __name__)


@dashboard_bp.route("/dashboard/stats", methods=["GET"])
def get_dashboard_stats():
    try:
        total = analyses_collection.count_documents({})

        positive = analyses_collection.count_documents({
            "sentiment": "Positive"
        })

        negative = analyses_collection.count_documents({
            "sentiment": "Negative"
        })

        neutral = analyses_collection.count_documents({
            "sentiment": "Neutral"
        })

        return jsonify({
            "success": True,
            "data": {
                "total_analyses": total,
                "positive": positive,
                "negative": negative,
                "neutral": neutral,
                "sentiment_distribution": {
                    "positive": positive,
                    "negative": negative,
                    "neutral": neutral
                }
            }
        }), 200

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500
