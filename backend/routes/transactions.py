from flask import Blueprint, g, request

from auth_utils import token_required
from db import get_db
from errors import ApiError
from services import fetch_transactions, transaction_summary

transactions_bp = Blueprint("transactions", __name__, url_prefix="/api")


@transactions_bp.get("/transactions")
@token_required
def transactions():
    trade_type = (request.args.get("type") or "").upper()
    if trade_type and trade_type not in ("BUY", "SELL"):
        raise ApiError("Order type must be BUY or SELL.", 400)

    keyword = request.args.get("q", "").strip()
    if len(keyword) > 50:
        raise ApiError("Search keyword is too long.", 400)

    try:
        limit = int(request.args.get("limit", 100))
    except ValueError:
        raise ApiError("Invalid limit parameter.", 400)
    limit = max(1, min(limit, 200))

    conn = get_db()
    try:
        return {
            "transactions": fetch_transactions(
                conn, g.user_id, limit=limit, trade_type=trade_type, keyword=keyword
            ),
            "summary": transaction_summary(conn, g.user_id),
        }
    finally:
        conn.close()
