import os
from datetime import timedelta

from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))


class Config:
    MYSQL_HOST = os.getenv("MYSQL_HOST", "127.0.0.1")
    MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
    MYSQL_USER = os.getenv("MYSQL_USER", "root")
    MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
    MYSQL_DB = os.getenv("MYSQL_DB", "stock_trading")

    JWT_SECRET = os.getenv("JWT_SECRET", "sakura-dev-secret")
    JWT_EXPIRES_HOURS = int(os.getenv("JWT_EXPIRES_HOURS", "72"))
    TOKEN_LIFETIME = timedelta(hours=JWT_EXPIRES_HOURS)

    FLASK_PORT = int(os.getenv("FLASK_PORT", "5000"))
    DEMO_PASSWORD = "sakura123"
