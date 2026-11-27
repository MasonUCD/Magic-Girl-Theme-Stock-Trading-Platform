"""Reset and initialise the stock_trading database from schema.sql.

Usage:
    python setup_db.py

WARNING: this script drops the existing stock_trading database and recreates
it from schema.sql (including sample users and stocks).
"""

import os
import sys

import pymysql

from config import Config

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SCHEMA_FILE = os.path.join(BASE_DIR, "schema.sql")


def split_statements(sql):
    cleaned = "\n".join(
        line for line in sql.splitlines() if not line.strip().startswith("--")
    )
    return [statement.strip() for statement in cleaned.split(";") if statement.strip()]


def main():
    if not os.path.exists(SCHEMA_FILE):
        sys.exit(f"schema.sql not found at {SCHEMA_FILE}")

    with open(SCHEMA_FILE, "r", encoding="utf-8") as handle:
        statements = split_statements(handle.read())

    print(f"Connecting to {Config.MYSQL_HOST}:{Config.MYSQL_PORT} as {Config.MYSQL_USER}")
    conn = pymysql.connect(
        host=Config.MYSQL_HOST,
        port=Config.MYSQL_PORT,
        user=Config.MYSQL_USER,
        password=Config.MYSQL_PASSWORD,
        charset="utf8mb4",
        autocommit=True,
    )
    try:
        with conn.cursor() as cur:
            for index, statement in enumerate(statements, start=1):
                cur.execute(statement)
        print(f"Done. Executed {len(statements)} statements.")
        print("Sample accounts (alice / bob / charlie) will use password: sakura123")
        print("Start the API once to hash the demo passwords automatically.")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
