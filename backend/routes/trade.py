from decimal import Decimal, ROUND_HALF_UP

from flask import Blueprint, g, request

from auth_utils import token_required
from db import get_db, iso, money
from errors import ApiError

trade_bp = Blueprint("trade", __name__, url_prefix="/api")


def _shares(quantity):
    return f"{quantity} share" if int(quantity) == 1 else f"{quantity} shares"


def _parse_quantity(value):
    try:
        quantity = int(value)
    except (TypeError, ValueError):
        raise ApiError("Please enter a valid share quantity.", 400)
    if quantity <= 0:
        raise ApiError("Quantity must be greater than 0.", 400)
    if quantity > 1_000_000:
        raise ApiError("A single order cannot exceed 1,000,000 shares.", 400)
    return quantity


@trade_bp.post("/orders")
@token_required
def create_order():
    data = request.get_json(silent=True) or {}

    try:
        stock_id = int(data.get("stock_id"))
    except (TypeError, ValueError):
        raise ApiError("Please select a stock to trade.", 400)

    order_type = str(data.get("order_type", "")).upper()
    if order_type not in ("BUY", "SELL"):
        raise ApiError("Order type must be BUY or SELL.", 400)

    quantity = _parse_quantity(data.get("quantity"))

    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT user_id, username, balance FROM Users WHERE user_id = %s FOR UPDATE",
                (g.user_id,),
            )
            user = cur.fetchone()
            if not user:
                raise ApiError("User not found.", 404)

            cur.execute(
                "SELECT stock_id, symbol, stock_name, current_price FROM Stocks "
                "WHERE stock_id = %s FOR UPDATE",
                (stock_id,),
            )
            stock = cur.fetchone()
            if not stock:
                raise ApiError("This stock does not exist or is unavailable.", 404)

            price = Decimal(stock["current_price"])
            total = (price * quantity).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            balance = Decimal(user["balance"])

            cur.execute(
                "SELECT quantity, average_price FROM Holdings "
                "WHERE user_id = %s AND stock_id = %s FOR UPDATE",
                (g.user_id, stock_id),
            )
            holding = cur.fetchone()
            holding_quantity = int(holding["quantity"]) if holding else 0

            if order_type == "BUY":
                if balance < total:
                    raise ApiError(
                        f"Insufficient balance: required ${money(total):,.2f}, "
                        f"available ${money(balance):,.2f}.",
                        400,
                    )

                new_balance = balance - total
                new_quantity = holding_quantity + quantity
                if holding:
                    old_cost = Decimal(holding["average_price"]) * holding_quantity
                    new_average = ((old_cost + total) / new_quantity).quantize(
                        Decimal("0.01"), rounding=ROUND_HALF_UP
                    )
                    cur.execute(
                        "UPDATE Holdings SET quantity = %s, average_price = %s "
                        "WHERE user_id = %s AND stock_id = %s",
                        (new_quantity, new_average, g.user_id, stock_id),
                    )
                else:
                    cur.execute(
                        "INSERT INTO Holdings (user_id, stock_id, quantity, average_price) "
                        "VALUES (%s, %s, %s, %s)",
                        (g.user_id, stock_id, quantity, price),
                    )
            else:
                if holding_quantity < quantity:
                    raise ApiError(
                        f"Insufficient holdings: you hold {_shares(holding_quantity)} "
                        f"and cannot sell {_shares(quantity)}.",
                        400,
                    )

                new_balance = balance + total
                new_quantity = holding_quantity - quantity
                if new_quantity == 0:
                    cur.execute(
                        "DELETE FROM Holdings WHERE user_id = %s AND stock_id = %s",
                        (g.user_id, stock_id),
                    )
                else:
                    cur.execute(
                        "UPDATE Holdings SET quantity = %s "
                        "WHERE user_id = %s AND stock_id = %s",
                        (new_quantity, g.user_id, stock_id),
                    )

            cur.execute(
                "UPDATE Users SET balance = %s WHERE user_id = %s",
                (new_balance, g.user_id),
            )

            cur.execute(
                """
                INSERT INTO Orders
                    (user_id, stock_id, order_type, quantity, price, total_amount, status)
                VALUES (%s, %s, %s, %s, %s, %s, 'SUCCESS')
                """,
                (g.user_id, stock_id, order_type, quantity, price, total),
            )
            order_id = cur.lastrowid

            cur.execute(
                "INSERT INTO Transactions (order_id, user_id, transaction_type, amount) "
                "VALUES (%s, %s, %s, %s)",
                (order_id, g.user_id, order_type, total),
            )

        conn.commit()

        return {
            "message": (
                f"Seal released! Bought {_shares(quantity)} of {stock['symbol']}."
                if order_type == "BUY"
                else f"Star echo! Sold {_shares(quantity)} of {stock['symbol']}."
            ),
            "order": {
                "order_id": order_id,
                "stock_id": stock_id,
                "symbol": stock["symbol"],
                "stock_name": stock["stock_name"],
                "order_type": order_type,
                "quantity": quantity,
                "price": money(price),
                "total_amount": money(total),
            },
            "balance": money(new_balance),
            "holding_quantity": new_quantity,
        }
    except ApiError:
        conn.rollback()
        raise
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
