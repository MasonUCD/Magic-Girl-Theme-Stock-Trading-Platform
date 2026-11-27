from flask import Blueprint, g

from auth_utils import token_required
from db import get_db
from services import build_portfolio, get_user

portfolio_bp = Blueprint("portfolio", __name__, url_prefix="/api")


@portfolio_bp.get("/portfolio")
@token_required
def portfolio():
    conn = get_db()
    try:
        user = get_user(conn, g.user_id)
        data = build_portfolio(conn, g.user_id)
        data["balance"] = user["balance"]
        data["total_assets"] = round(
            user["balance"] + data["holdings_value"], 2
        )
        return data
    finally:
        conn.close()
