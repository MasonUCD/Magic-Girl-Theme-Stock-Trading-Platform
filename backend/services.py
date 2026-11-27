from decimal import Decimal

from db import iso, money
from errors import ApiError

HASH_PREFIXES = ("scrypt:", "pbkdf2:", "argon2")


def public_user(row):
    return {
        "user_id": row["user_id"],
        "username": row["username"],
        "email": row["email"],
        "balance": money(row["balance"]),
        "created_at": iso(row.get("created_at")),
    }


def get_user(conn, user_id):
    with conn.cursor() as cur:
        cur.execute(
            "SELECT user_id, username, email, balance, created_at FROM Users WHERE user_id = %s",
            (user_id,),
        )
        row = cur.fetchone()
    if not row:
        raise ApiError("Magician not found. Please sign in again.", 404)
    return public_user(row)


def build_portfolio(conn, user_id):
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT h.stock_id, h.quantity, h.average_price,
                   s.symbol, s.stock_name, s.current_price, s.market
            FROM Holdings h
            JOIN Stocks s ON s.stock_id = h.stock_id
            WHERE h.user_id = %s
            ORDER BY (h.quantity * s.current_price) DESC, s.symbol
            """,
            (user_id,),
        )
        rows = cur.fetchall()

    holdings = []
    total_cost = Decimal("0")
    total_value = Decimal("0")

    for row in rows:
        quantity = int(row["quantity"])
        average_price = Decimal(row["average_price"])
        current_price = Decimal(row["current_price"])
        cost = (average_price * quantity).quantize(Decimal("0.01"))
        value = (current_price * quantity).quantize(Decimal("0.01"))
        profit = value - cost
        total_cost += cost
        total_value += value
        holdings.append(
            {
                "stock_id": row["stock_id"],
                "symbol": row["symbol"],
                "stock_name": row["stock_name"],
                "market": row["market"],
                "quantity": quantity,
                "average_price": money(average_price),
                "current_price": money(current_price),
                "cost_value": money(cost),
                "market_value": money(value),
                "profit": money(profit),
                "profit_pct": money(profit / cost * 100) if cost else 0.0,
            }
        )

    total_profit = total_value - total_cost
    for item in holdings:
        item["weight"] = (
            money(Decimal(item["market_value"]) / total_value * 100)
            if total_value
            else 0.0
        )

    return {
        "holdings": holdings,
        "total_cost": money(total_cost),
        "holdings_value": money(total_value),
        "total_profit": money(total_profit),
        "total_profit_pct": money(total_profit / total_cost * 100)
        if total_cost
        else 0.0,
        "holdings_count": len(holdings),
    }


def serialize_transaction(row):
    return {
        "transaction_id": row["transaction_id"],
        "order_id": row["order_id"],
        "type": row["transaction_type"],
        "symbol": row["symbol"],
        "stock_name": row["stock_name"],
        "quantity": row["quantity"],
        "price": money(row["price"]),
        "amount": money(row["amount"]),
        "date": iso(row["transaction_date"]),
    }


def fetch_transactions(conn, user_id, limit=100, trade_type=None, keyword=None):
    sql = """
        SELECT t.transaction_id, t.order_id, t.transaction_type, t.amount,
               t.transaction_date, o.quantity, o.price,
               s.symbol, s.stock_name
        FROM Transactions t
        JOIN Orders o ON o.order_id = t.order_id
        JOIN Stocks s ON s.stock_id = o.stock_id
        WHERE t.user_id = %s
    """
    params = [user_id]

    if trade_type in ("BUY", "SELL"):
        sql += " AND t.transaction_type = %s"
        params.append(trade_type)

    if keyword:
        like = f"%{keyword}%"
        sql += " AND (s.symbol LIKE %s OR s.stock_name LIKE %s)"
        params.extend([like, like])

    sql += " ORDER BY t.transaction_date DESC, t.transaction_id DESC LIMIT %s"
    params.append(limit)

    with conn.cursor() as cur:
        cur.execute(sql, params)
        rows = cur.fetchall()

    return [serialize_transaction(row) for row in rows]


def transaction_summary(conn, user_id):
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT
                COUNT(*) AS total_count,
                COALESCE(SUM(transaction_type = 'BUY'), 0) AS buy_count,
                COALESCE(SUM(transaction_type = 'SELL'), 0) AS sell_count,
                COALESCE(SUM(CASE WHEN transaction_type = 'BUY' THEN amount END), 0) AS buy_amount,
                COALESCE(SUM(CASE WHEN transaction_type = 'SELL' THEN amount END), 0) AS sell_amount
            FROM Transactions
            WHERE user_id = %s
            """,
            (user_id,),
        )
        row = cur.fetchone()
    return {
        "total_count": int(row["total_count"]),
        "buy_count": int(row["buy_count"]),
        "sell_count": int(row["sell_count"]),
        "buy_amount": money(row["buy_amount"]),
        "sell_amount": money(row["sell_amount"]),
    }
