import logging
import os
from datetime import datetime
from functools import wraps

from bson.objectid import ObjectId
from dotenv import load_dotenv
from flask import Flask, jsonify, request, session
from flask_bcrypt import Bcrypt
from flask_cors import CORS
from pymongo import MongoClient, errors as pymongo_errors
from pymongo.errors import DuplicateKeyError

try:
    from transformers import pipeline  # optional; heavy dependency
except Exception:
    pipeline = None

from truthy.groq_classifier import GroqFactChecker

# --- 1. CONFIGURATION & INITIALIZATION ---

load_dotenv()

# Basic logging setup
logging.basicConfig(
    level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s"
)

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY")
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SECURE"] = (
    os.environ.get("FLASK_ENV") == "production"
)  # True in prod

CORS(app, supports_credentials=True)
bcrypt = Bcrypt(app)

# --- 2. DATABASE SETUP ---

db_connected = False
try:
    client = MongoClient(
        os.environ.get("MONGO_URI", "mongodb://localhost:27017/"),
        serverSelectionTimeoutMS=5000,
    )
    client.admin.command("ping")  # Check connection
    db = client.truthy
    users_collection = db.users
    evaluations_collection = db.evaluations
    notes_collection = db.notes

    # Create indexes for performance and data integrity
    evaluations_collection.create_index([("site", 1), ("post_id", 1)], unique=True)
    notes_collection.create_index("post_id")
    users_collection.create_index("username", unique=True)

    db_connected = True
    logging.info("MongoDB connected and indexes ensured.")
except pymongo_errors.ConnectionFailure as e:
    logging.error(f"Could not connect to MongoDB: {e}")

# --- 3. AI MODEL LOADING ---

models_loaded = False
classifier = None
fact_checker = None

try:
    logging.info("Loading AI models...")
    # Initialize Groq fact checker
    groq_api_key = os.environ.get("GROQ_API_KEY")
    if not groq_api_key:
        logging.warning(
            "GROQ_API_KEY not found in environment variables. Skipping Groq fact checker initialization."
        )
        fact_checker = None
    else:
        fact_checker = GroqFactChecker(api_key=groq_api_key)

    # Load classifier model as backup (may be large; can fail if env lacks torch)
    if pipeline is not None:
        classifier = pipeline(
            "zero-shot-classification", model="textattack/roberta-base-MNLI"
        )
    else:
        classifier = None
    models_loaded = True
    logging.info("AI models loaded successfully.")
except Exception as e:
    logging.error(f"Failed to load AI models: {e}")

# --- 4. HELPER FUNCTIONS & DECORATORS ---


def login_required(f):
    """Decorator to protect routes that require a logged-in user."""

    @wraps(f)
    def decorated_function(*args, **kwargs):
        if "user_id" not in session:
            return jsonify({"error": "Authentication required"}), 401
        return f(*args, **kwargs)

    return decorated_function


def extract_claims_with_groq(text: str):
    """Extract claims from text using Groq LLM."""
    if not fact_checker:
        logging.warning(
            "Groq fact checker not available. Using original text as claim."
        )
        return text

    try:
        extracted_claim = fact_checker.extract_claims(text)

        # print(f"Extracted claim: {extracted_claim}")

        # Handle the case where no claim is found
        if not extracted_claim:
            return text
        if (
            isinstance(extracted_claim, str)
            and "no verifiable claim" in extracted_claim.lower()
        ):
            return text

        return extracted_claim
    except Exception as e:
        logging.error(f"Groq claim extraction failed: {e}")
        return text  # Fallback to original text


def run_verification_pipeline(text: str, media_url: str = None):
    """Runs the full AI verification pipeline."""
    # Use the Groq fact checker if available
    if fact_checker:
        try:
            result = fact_checker.analyze_text(text)
            logging.info(f"Groq analysis result: {result}")
            return result
        except Exception as e:
            logging.error(f"Groq fact checker failed: {e}")
            logging.info("Falling back to basic classifier")
            # Fall back to the basic classifier

    # Fallback to the basic classifier if Groq is unavailable
    claim = text
    try:
        # If no classifier was loaded (e.g., missing torch), return a safe default
        if not models_loaded or classifier is None:
            logging.warning(
                "Backup classifier not available; returning unverifiable result."
            )
            return {
                "claim": claim,
                "status": "unverifiable",
                "confidence": 0.5,
                "all_scores": {"unverifiable": 0.5},
                "ai_generated": False,
                "reason": "Classifier unavailable in this environment.",
            }

        # Classification using the backup classifier
        labels = ["true", "false", "unverifiable"]
        classification_result = classifier(claim, candidate_labels=labels)
        all_scores = dict(
            zip(
                classification_result["labels"],
                [round(s, 2) for s in classification_result["scores"]],
            )
        )

        # Check for ambiguity
        sorted_scores = sorted(
            all_scores.items(), key=lambda item: item[1], reverse=True
        )
        top_label, confidence = sorted_scores[0]
        if (
            len(sorted_scores) > 1
            and (sorted_scores[0][1] - sorted_scores[1][1]) < 0.15
        ):
            top_label = "ambiguous"

        status_map = {
            "true": "approved",
            "false": "disputed",
            "unverifiable": "unverifiable",
            "ambiguous": "ambiguous",
        }
        status = status_map.get(top_label, "unverifiable")

        # 3. AI-generated media flag
        ai_keywords = ["ai", "midjourney", "stable diffusion", "dall-e"]
        ai_generated = any(kw in text.lower() for kw in ai_keywords)
        if not ai_generated and media_url:
            ai_generated = "unknown"  # Needs further analysis

        # 4. Reasoning
        reason = f"Claim '{claim}' was classified as '{status}' with {confidence * 100:.0f}% confidence."

        return {
            "claim": claim,
            "status": status,
            "confidence": confidence,
            "all_scores": all_scores,
            "ai_generated": ai_generated,
            "reason": reason,
        }
    except Exception as e:
        logging.error(f"Classification failed: {e}")
        return {
            "claim": text[:100] + "..." if len(text) > 100 else text,
            "status": "unverifiable",
            "confidence": 0.5,
            "reason": "Could not analyze this content due to a technical error.",
        }


# --- 5. API ROUTES ---


@app.route("/api/health", methods=["GET"])
def health_check():
    """Provides a health check for the service."""
    db_status = False
    if db_connected:
        try:
            client.admin.command("ping")
            db_status = True
        except pymongo_errors.ConnectionFailure:
            db_status = False
    return jsonify({"status": "ok", "db": db_status, "models": models_loaded})


@app.route("/api/register", methods=["POST"])
def register():
    """Registers a new user."""
    if not db_connected:
        return jsonify({"error": "Database not connected"}), 503
    data = request.get_json()
    username = data.get("username")
    password = data.get("password")

    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400

    try:
        password_hash = bcrypt.generate_password_hash(password).decode("utf-8")
        users_collection.insert_one(
            {
                "username": username,
                "password_hash": password_hash,
                "created_at": datetime.utcnow(),
            }
        )
        return jsonify({"status": "ok"}), 201
    except DuplicateKeyError:
        return jsonify({"error": "Username already exists"}), 400
    except Exception as e:
        logging.error(f"Registration failed for {username}: {e}")
        return jsonify({"error": "Registration failed"}), 500


@app.route("/api/login", methods=["POST"])
def login():
    """Logs in a user and creates a session."""
    if not db_connected:
        return jsonify({"error": "Database not connected"}), 503
    data = request.get_json()
    username = data.get("username")
    password = data.get("password")
    user = users_collection.find_one({"username": username})

    if user and bcrypt.check_password_hash(user["password_hash"], password):
        session["user_id"] = str(user["_id"])
        session["username"] = user["username"]
        return jsonify({"status": "ok"})

    return jsonify({"error": "Invalid username or password"}), 401


@app.route("/api/me", methods=["GET"])
@login_required
def me():
    """Returns the currently logged-in user's info."""
    return jsonify({"username": session.get("username")})


@app.route("/api/logout", methods=["GET", "POST"])
def logout():
    """Logs out the user by clearing the session."""
    session.clear()
    return jsonify({"status": "ok"})


@app.route("/api/analyze", methods=["POST"])
@login_required
def analyze():
    """Analyzes text by running the full verification pipeline."""
    if not db_connected:
        return jsonify({"error": "Database not connected"}), 503
    data = request.get_json()
    # print(data)
    site, post_id, text = data.get("site"), data.get("post_id"), data.get("text")
    media_url = data.get("media_url")

    if not all([site, post_id, text]):
        return jsonify({"error": "Missing site, post_id, or text"}), 400

    try:
        existing = evaluations_collection.find_one({"site": site, "post_id": post_id})
        if existing:
            existing["_id"] = str(existing["_id"])
            return jsonify(existing)

        evaluation_result = run_verification_pipeline(text, media_url)
        new_evaluation = {
            "site": site,
            "post_id": post_id,
            "text": text,
            "evaluation": evaluation_result,
            "created_at": datetime.utcnow(),
        }
        result = evaluations_collection.insert_one(new_evaluation)
        new_evaluation["_id"] = str(result.inserted_id)
        # print(new_evaluation)
        return jsonify(new_evaluation), 201

    except DuplicateKeyError:
        # Race condition: another request inserted it. Fetch and return.
        existing = evaluations_collection.find_one({"site": site, "post_id": post_id})
        if existing:
            existing["_id"] = str(existing["_id"])
            return jsonify(existing)
        return jsonify({"error": "Analysis conflict, please try again."}), 409
    except pymongo_errors.ConnectionFailure:
        return jsonify({"error": "Database connection failed"}), 500


@app.route("/api/evaluation/<path:site>/<post_id>", methods=["GET"])
@login_required
def get_evaluation(site, post_id):
    """Retrieves a specific evaluation from the database."""
    if not db_connected:
        return jsonify({"error": "Database not connected"}), 503
    evaluation = evaluations_collection.find_one({"site": site, "post_id": post_id})
    if evaluation:
        evaluation["_id"] = str(evaluation["_id"])
        return jsonify(evaluation)
    return jsonify({"error": "Evaluation not found"}), 404


@app.route("/api/notes/<post_id>", methods=["POST"])
@login_required
def add_note(post_id):
    """Adds a community note to a post."""
    if not db_connected:
        return jsonify({"error": "Database not connected"}), 503
    data = request.get_json()
    note_text = data.get("note")
    if not note_text:
        return jsonify({"error": "Note text is required"}), 400

    new_note = {
        "post_id": post_id,
        "note": note_text,
        "author": session["username"],
        "upvotes": 0,
        "downvotes": 0,
        "created_at": datetime.utcnow(),
        "voted_up_by": [],
        "voted_down_by": [],
    }
    result = notes_collection.insert_one(new_note)
    new_note["_id"] = str(result.inserted_id)
    return jsonify(new_note), 201


@app.route("/api/notes/<post_id>", methods=["GET"])
@login_required
def get_notes(post_id):
    """Retrieves all notes for a given post_id."""
    if not db_connected:
        return jsonify({"error": "Database not connected"}), 503
    notes = list(notes_collection.find({"post_id": post_id}))
    for note in notes:
        note["_id"] = str(note["_id"])
    return jsonify(notes)


@app.route("/api/notes/<post_id>/vote", methods=["POST"])
@login_required
def vote_note(post_id):
    """Upvotes or downvotes a specific note, preventing spam."""
    if not db_connected:
        return jsonify({"error": "Database not connected"}), 503
    data = request.get_json()
    note_id, vote_type = data.get("note_id"), data.get("vote")
    user_id = session["user_id"]

    if not note_id or vote_type not in ["up", "down"]:
        return jsonify(
            {"error": "note_id and a valid vote ('up' or 'down') are required"}
        ), 400

    note = notes_collection.find_one({"_id": ObjectId(note_id)})
    if not note:
        return jsonify({"error": "Note not found"}), 404

    # Prevent re-voting
    if user_id in note.get("voted_up_by", []) or user_id in note.get(
        "voted_down_by", []
    ):
        return jsonify({"error": "You have already voted on this note"}), 403

    update_query = {
        "$inc": {"upvotes" if vote_type == "up" else "downvotes": 1},
        "$push": {"voted_up_by" if vote_type == "up" else "voted_down_by": user_id},
    }
    notes_collection.update_one({"_id": ObjectId(note_id)}, update_query)
    return jsonify({"status": "ok"})


# --- 6. MAIN EXECUTION ---

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
