import re

import pymysql
from flask import Blueprint, g, request
from werkzeug.security import check_password_hash, generate_password_hash

from auth_utils import create_token, token_required
from db import get_db
from errors import ApiError
from services import get_user, public_user

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

USERNAME_RE = re.compile(r"^[A-Za-z0-9_]{3,20}$")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if not USERNAME_RE.match(username):
        raise ApiError("Username must be 3-20 letters, numbers, or underscores.", 400)
    if not EMAIL_RE.match(email) or len(email) > 100:
        raise ApiError("Please enter a valid email address.", 400)
    if len(password) < 6 or len(password) > 64:
        raise ApiError("Password must be between 6 and 64 characters.", 400)

    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT username, email FROM Users WHERE username = %s OR email = %s",
                (username, email),
            )
            exists = cur.fetchone()
            if exists:
                if exists["username"].lower() == username.lower():
                    raise ApiError("This username is already taken.", 409)
                raise ApiError("This email is already registered.", 409)

            cur.execute(
                "INSERT INTO Users (username, email, password) VALUES (%s, %s, %s)",
                (username, email, generate_password_hash(password)),
            )
            user_id = cur.lastrowid
            cur.execute(
                "SELECT user_id, username, email, balance, created_at FROM Users WHERE user_id = %s",
                (user_id,),
            )
            user = public_user(cur.fetchone())
        conn.commit()
    except ApiError:
        conn.rollback()
        raise
    except pymysql.err.IntegrityError:
        conn.rollback()
        raise ApiError("Registration conflicts with an existing account.", 409)
    finally:
        conn.close()

    return {
        "message": "Seal released! Welcome to Sakura Exchange.",
        "token": create_token(user_id),
        "user": user,
    }, 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    account = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))

    if not account or not password:
        raise ApiError("Please enter your username and password.", 400)

    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT user_id, username, email, password, balance, created_at "
                "FROM Users WHERE username = %s OR email = %s LIMIT 1",
                (account, account.lower()),
            )
            row = cur.fetchone()
        if not row or not check_password_hash(row["password"], password):
            raise ApiError("Incorrect username or password. The magic circle did not respond.", 401)

        user = public_user(row)
    finally:
        conn.close()

    return {
        "message": "Welcome back, magician.",
        "token": create_token(user["user_id"]),
        "user": user,
    }


@auth_bp.get("/me")
@token_required
def me():
    conn = get_db()
    try:
        return {"user": get_user(conn, g.user_id)}
    finally:
        conn.close()
