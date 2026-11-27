
from flask import Flask, jsonify
from flask_cors import CORS

from backend.config import db

from backend.routes.analysis_routes import analysis_bp
from backend.routes.history_routes import history_bp
from backend.routes.dashboard_routes import dashboard_bp
from backend.routes.batch_routes import batch_bp

app = Flask(__name__)

CORS(app)

# Register all API routes
app.register_blueprint(analysis_bp, url_prefix="/api")
app.register_blueprint(history_bp, url_prefix="/api")
app.register_blueprint(dashboard_bp, url_prefix="/api")
app.register_blueprint(batch_bp, url_prefix="/api")


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "success": True,
        "message": "SmartSentiment Analytics API is running!",
        "database": db.name
    })


@app.route("/api/health", methods=["GET"])
def health():
    try:
        db.client.admin.command("ping")

        return jsonify({
            "success": True,
            "message": "Backend and MongoDB are connected!"
        }), 200

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


if __name__ == "__main__":
    app.run(
        debug=True,
        host="127.0.0.1",
        port=5000
    )
