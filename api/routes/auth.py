from api.security.rate_limit import allow_login

import os

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    Response,
)
from pydantic import BaseModel, Field, ConfigDict

from api.security.sessions import (
    COOKIE_NAME,
    SESSION_HOURS,
    create_session,
    get_session_user,
    revoke_session,
)

router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Authentication"],
)

SECURE_COOKIE = (
    os.getenv("HOUSHBIN_ENV", "development")
    != "development"
)

ALLOWED_ORIGIN = os.getenv(
    "HOUSHBIN_PUBLIC_ORIGIN",
    "http://127.0.0.1:5173",
)


if os.getenv("HOUSHBIN_ENV") == "production":
    from urllib.parse import urlsplit

    origin = urlsplit(ALLOWED_ORIGIN)

    if (
        origin.scheme != "https"
        or not origin.hostname
        or origin.username is not None
        or origin.password is not None
        or origin.path
        or origin.query
        or origin.fragment
    ):
        raise RuntimeError(
            "Production requires a valid HTTPS origin."
        )

    if not SECURE_COOKIE:
        raise RuntimeError(
            "Production requires secure session cookies."
        )


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(
        min_length=3,
        max_length=254,
    )

    password: str = Field(
        min_length=1,
        max_length=128,
    )


def require_origin(request: Request):
    if request.headers.get("origin") != ALLOWED_ORIGIN:
        raise HTTPException(
            status_code=403,
            detail="Request origin not permitted.",
        )


def require_user(request: Request):
    token = request.cookies.get(COOKIE_NAME)
    user = get_session_user(token)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Authentication required.",
        )

    return user


def require_admin(user=Depends(require_user)):
    if "admin" not in user["roles"]:
        raise HTTPException(
            status_code=403,
            detail="Administrator access required.",
        )

    return user


@router.post("/login")
def login(
    credentials: LoginRequest,
    request: Request,
    response: Response,
):
    require_origin(request)

    ip_address = (
        request.client.host
        if request.client else "unknown"
    )

    if not allow_login(credentials.email, ip_address):
        raise HTTPException(
            status_code=429,
            detail="Too many login attempts. Try again later.",
            headers={"Retry-After": "900"},
        )

    token = create_session(
        credentials.email,
        credentials.password,
    )

    if not token:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password.",
        )

    revoke_session(
        request.cookies.get(COOKIE_NAME)
    )

    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=SECURE_COOKIE,
        samesite="strict",
        max_age=SESSION_HOURS * 3600,
        path="/",
    )

    response.headers["Cache-Control"] = "no-store"

    return {
        "authenticated": True,
        "user": get_session_user(token),
    }


@router.get("/me")
def me(
    response: Response,
    user=Depends(require_user),
):
    response.headers["Cache-Control"] = "no-store"

    return {
        "authenticated": True,
        "user": user,
    }


@router.post("/logout")
def logout(
    request: Request,
    response: Response,
):
    require_origin(request)

    revoke_session(
        request.cookies.get(COOKIE_NAME)
    )

    response.delete_cookie(
        COOKIE_NAME,
        path="/",
        secure=SECURE_COOKIE,
        httponly=True,
        samesite="strict",
    )

    response.headers["Cache-Control"] = "no-store"

    return {
        "authenticated": False,
    }


@router.get("/admin/check")
def admin_check(user=Depends(require_admin)):
    return {
        "authorized": True,
        "roles": user["roles"],
    }
