import logging
import os

from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException
from werkzeug.security import generate_password_hash

from config import Config
from db import get_db
from errors import ApiError
from routes.auth import auth_bp
from routes.dashboard import dashboard_bp
from routes.market import market_bp, prime_price_reference
from routes.portfolio import portfolio_bp
from routes.trade import trade_bp
from routes.transactions import transactions_bp
from services import HASH_PREFIXES

logging.basicConfig(level=logging.INFO, format="[%(levelname)s] %(message)s")
logger = logging.getLogger("sakura-exchange")


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    app.json.ensure_ascii = False

    CORS(
        app,
        resources={r"/api/*": {"origins": "*"}},
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(market_bp)
    app.register_blueprint(trade_bp)
    app.register_blueprint(portfolio_bp)
    app.register_blueprint(transactions_bp)
    app.register_blueprint(dashboard_bp)

    @app.get("/api/health")
    def health():
        try:
            conn = get_db()
            try:
                with conn.cursor() as cur:
                    cur.execute("SELECT 1 AS ok")
                    cur.fetchone()
            finally:
                conn.close()
            return {"status": "ok", "service": "sakura-exchange", "database": "online"}
        except Exception as exc:  # pragma: no cover - diagnostic endpoint
            logger.warning("Health check failed: %s", exc)
            return {"status": "degraded", "database": "offline"}, 503

    @app.errorhandler(ApiError)
    def handle_api_error(error):
        return jsonify({"message": error.message}), error.status

    @app.errorhandler(HTTPException)
    def handle_http_error(error):
        if error.description and error.code == 404:
            return jsonify({"message": "This magic path does not exist."}), 404
        return jsonify({"message": error.description or "Request failed."}), error.code

    @app.errorhandler(Exception)
    def handle_unexpected(error):  # pragma: no cover - safety net
        logger.exception("Unhandled exception: %s", error)
        return jsonify({"message": "The magic circle is unstable. Please try again later."}), 500

    with app.app_context():
        try:
            _prepare_database()
        except Exception as exc:  # pragma: no cover - startup diagnostics
            logger.warning("Database preparation skipped: %s", exc)

    return app


def _prepare_database():
    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT user_id, password FROM Users")
            rows = cur.fetchall()
            updated = 0
            for row in rows:
                stored = row["password"] or ""
                if not stored.startswith(HASH_PREFIXES):
                    cur.execute(
                        "UPDATE Users SET password = %s WHERE user_id = %s",
                        (generate_password_hash(Config.DEMO_PASSWORD), row["user_id"]),
                    )
                    updated += 1
        conn.commit()
        prime_price_reference(conn)
        if updated:
            logger.info(
                "Prepared %s demo account(s) with password '%s'",
                updated,
                Config.DEMO_PASSWORD,
            )
        logger.info("Sakura Exchange database ready")
    finally:
        conn.close()


app = create_app()

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=Config.FLASK_PORT,
        debug=os.getenv("FLASK_DEBUG", "1") == "1",
    )
