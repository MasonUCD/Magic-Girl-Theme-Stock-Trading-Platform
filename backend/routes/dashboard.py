from flask import Blueprint, g

from auth_utils import token_required
from db import get_db
from services import build_portfolio, fetch_transactions, get_user

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api")


@dashboard_bp.get("/dashboard")
@token_required
def dashboard():
    conn = get_db()
    try:
        user = get_user(conn, g.user_id)
        portfolio = build_portfolio(conn, g.user_id)
        recent = fetch_transactions(conn, g.user_id, limit=6)

        return {
            "user": user,
            "balance": user["balance"],
            "holdings_value": portfolio["holdings_value"],
            "total_assets": round(user["balance"] + portfolio["holdings_value"], 2),
            "total_profit": portfolio["total_profit"],
            "total_profit_pct": portfolio["total_profit_pct"],
            "holdings_count": portfolio["holdings_count"],
            "allocation": [
                {
                    "symbol": item["symbol"],
                    "stock_name": item["stock_name"],
                    "market_value": item["market_value"],
                    "weight": item["weight"],
                }
                for item in portfolio["holdings"]
            ],
            "recent_transactions": recent,
        }
    finally:
        conn.close()
