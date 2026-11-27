from datetime import datetime, timezone
from functools import wraps

import jwt
from flask import current_app, g, request

from errors import ApiError


def create_token(user_id):
    payload = {
        "uid": int(user_id),
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + current_app.config["TOKEN_LIFETIME"],
    }
    return jwt.encode(payload, current_app.config["JWT_SECRET"], algorithm="HS256")


def token_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            raise ApiError("Please sign in to Sakura Exchange.", 401)

        token = header[7:].strip()
        try:
            payload = jwt.decode(
                token, current_app.config["JWT_SECRET"], algorithms=["HS256"]
            )
        except jwt.ExpiredSignatureError:
            raise ApiError("Your session has expired. Please sign in again.", 401)
        except jwt.InvalidTokenError:
            raise ApiError("Invalid credentials. Please sign in again.", 401)

        g.user_id = int(payload["uid"])
        return view(*args, **kwargs)

    return wrapper
