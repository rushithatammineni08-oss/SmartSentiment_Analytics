
from flask import Blueprint, request, jsonify
from datetime import datetime, timezone

from backend.services.sentiment_service import sentiment_service
from backend.config import analyses_collection

analysis_bp = Blueprint("analysis", __name__)


@analysis_bp.route("/analyze", methods=["POST"])
def analyze_text():
    try:
        data = request.get_json(silent=True)

        if not data or "text" not in data:
            return jsonify({
                "success": False,
                "message": "Please provide text for analysis."
            }), 400

        text = data["text"]

        if not isinstance(text, str) or not text.strip():
            return jsonify({
                "success": False,
                "message": "Text cannot be empty."
            }), 400

        result = sentiment_service.analyze_sentiment(text)
        created_at = datetime.now(timezone.utc)

        document = {
            **result,
            "text": text.strip(),
            "actual_sentiment": None,
            "verified_at": None,
            "created_at": created_at
        }

        inserted = analyses_collection.insert_one(document)

        return jsonify({
            "success": True,
            "analysis_id": str(inserted.inserted_id),
            "data": {
                **result,
                "text": text.strip(),
                "actual_sentiment": None,
                "created_at": created_at.isoformat()
            }
        }), 200

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500
