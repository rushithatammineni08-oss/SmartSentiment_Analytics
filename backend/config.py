
import os
from pathlib import Path
from dotenv import load_dotenv
from pymongo import MongoClient

# Load .env from the backend directory
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

MONGO_URI = os.getenv("MONGO_URI")
DB_NAME = os.getenv("DB_NAME")

if not MONGO_URI or not DB_NAME:
    raise ValueError(
        "MongoDB configuration missing. Check backend/.env"
    )

client = MongoClient(
    MONGO_URI,
    serverSelectionTimeoutMS=5000
)

# Verify MongoDB connection
client.admin.command("ping")

db = client[DB_NAME]

# Database collections
users_collection = db["users"]
analyses_collection = db["analyses"]
batch_analyses_collection = db["batch_analyses"]

print("MongoDB connected successfully!")
print(f"Database: {DB_NAME}")