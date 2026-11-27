import pymysql
from flask import current_app
from pymysql.cursors import DictCursor


def get_db():
    """Create a new MySQL connection with a dictionary cursor."""
    return pymysql.connect(
        host=current_app.config["MYSQL_HOST"],
        port=current_app.config["MYSQL_PORT"],
        user=current_app.config["MYSQL_USER"],
        password=current_app.config["MYSQL_PASSWORD"],
        database=current_app.config["MYSQL_DB"],
        charset="utf8mb4",
        cursorclass=DictCursor,
        autocommit=False,
    )


def money(value):
    return round(float(value or 0), 2)


def iso(value):
    return value.strftime("%Y-%m-%dT%H:%M:%S") if value else None


def verify_database():
    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) AS total FROM Stocks")
            return cur.fetchone()["total"]
    finally:
        conn.close()
