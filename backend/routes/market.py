import random
import threading
import time
from decimal import Decimal, ROUND_HALF_UP

from flask import Blueprint, g, request

from auth_utils import token_required
from db import get_db, money
from errors import ApiError

market_bp = Blueprint("market", __name__, url_prefix="/api")

_price_lock = threading.Lock()
_reference_prices = {}
_last_tick = 0.0


def _q(value):
    return Decimal(value).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def prime_price_reference(conn=None):
    """Remember the opening prices so the UI can show a daily change."""
    global _reference_prices
    if _reference_prices:
        return
    own_connection = conn is None
    conn = conn or get_db()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT stock_id, current_price FROM Stocks")
            rows = cur.fetchall()
        _reference_prices = {
            row["stock_id"]: Decimal(row["current_price"]) for row in rows
        }
    finally:
        if own_connection:
            conn.close()


def _tick_prices(conn):
    """Add a tiny random walk so the market feels alive like a live terminal."""
    global _last_tick
    now = time.monotonic()
    if now - _last_tick < 3:
        return
    _last_tick = now

    with _price_lock:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT stock_id, current_price FROM Stocks ORDER BY stock_id FOR UPDATE"
            )
            rows = cur.fetchall()

            changed = False
            for row in rows:
                stock_id = row["stock_id"]
                current = Decimal(row["current_price"])
                reference = _reference_prices.get(stock_id, current)
                if random.random() > 0.45:
                    continue

                drift = Decimal(str(random.uniform(-0.0045, 0.0045)))
                new_price = _q(current * (Decimal("1") + drift))
                floor = _q(reference * Decimal("0.85"))
                ceiling = _q(reference * Decimal("1.15"))
                new_price = max(min(new_price, ceiling), floor, Decimal("1.00"))

                if new_price != current:
                    cur.execute(
                        "UPDATE Stocks SET current_price = %s WHERE stock_id = %s",
                        (new_price, stock_id),
                    )
                    changed = True

        if changed:
            conn.commit()
        else:
            conn.rollback()


@market_bp.get("/stocks")
@token_required
def list_stocks():
    keyword = request.args.get("q", "").strip()
    if len(keyword) > 50:
        raise ApiError("Search keyword is too long.", 400)

    conn = get_db()
    try:
        _tick_prices(conn)

        sql = """
            SELECT s.stock_id, s.symbol, s.stock_name, s.current_price, s.market,
                   COALESCE(h.quantity, 0) AS owned
            FROM Stocks s
            LEFT JOIN Holdings h
                   ON h.stock_id = s.stock_id AND h.user_id = %s
        """
        params = [g.user_id]
        if keyword:
            like = f"%{keyword}%"
            sql += " WHERE s.symbol LIKE %s OR s.stock_name LIKE %s"
            params.extend([like, like])
        sql += " ORDER BY s.symbol"

        with conn.cursor() as cur:
            cur.execute(sql, params)
            rows = cur.fetchall()

        stocks = []
        for row in rows:
            price = Decimal(row["current_price"])
            reference = _reference_prices.get(row["stock_id"], price)
            change = (price - reference) / reference * 100 if reference else Decimal("0")
            stocks.append(
                {
                    "stock_id": row["stock_id"],
                    "symbol": row["symbol"],
                    "stock_name": row["stock_name"],
                    "current_price": money(price),
                    "market": row["market"],
                    "owned": int(row["owned"]),
                    "change_pct": money(change),
                }
            )

        return {"stocks": stocks, "updated_at": int(time.time())}
    finally:
        conn.close()
