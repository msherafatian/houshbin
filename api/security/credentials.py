import hashlib
import secrets

from pwdlib import PasswordHash


password_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    if not 12 <= len(password) <= 128:
        raise ValueError(
            "Password must contain between "
            "12 and 128 characters."
        )

    return password_hasher.hash(password)


def verify_password(
    password: str,
    stored_hash: str,
) -> bool:
    if len(password) > 128:
        return False

    return password_hasher.verify(
        password,
        stored_hash,
    )


def generate_session_token() -> str:
    return secrets.token_urlsafe(32)


def hash_session_token(token: str) -> str:
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()
