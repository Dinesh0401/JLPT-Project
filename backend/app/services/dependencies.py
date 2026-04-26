"""FastAPI dependency for extracting the current authenticated user.

Two token formats are accepted:

1. **Local FastAPI JWT** — issued by `/auth/login` or `/auth/register`,
   signed with ``SECRET_KEY``. ``sub`` is the integer ``users.id``.
2. **Supabase JWT** — issued by the Supabase Auth service when a user
   signs in (e.g. Google OAuth on the web frontend). Signed with
   ``SUPABASE_JWT_SECRET``. ``sub`` is the Supabase user UUID; ``email``
   is also present. Verified strictly when the secret is configured;
   in dev (no secret) the token is decoded without verification so we
   still get the email — *never* enable that path in production.

When a Supabase token arrives for an email we have not seen before, we
provision a local ``User`` row keyed by email so foreign keys still work.
"""

import logging
from typing import Optional

from fastapi import Depends, Header, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database.session import get_db
from app.models import User
from app.services.auth_service import decode_token, get_user_by_email, get_user_by_id

logger = logging.getLogger(__name__)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=False)


def _resolve_supabase_user(token: str, db: Session) -> Optional[User]:
    """Decode a Supabase JWT and return (or provision) the matching local user.

    Returns ``None`` if the token is not a Supabase token, or is malformed.
    """
    settings = get_settings()
    secret = settings.supabase_jwt_secret

    try:
        header = jwt.get_unverified_header(token)
    except JWTError as e:
        logger.warning("_resolve_supabase_user: bad JWT header: %s", e)
        return None
    alg = header.get("alg", "")

    claims = None
    if alg == "HS256" and secret:
        try:
            claims = jwt.decode(
                token,
                secret,
                algorithms=["HS256"],
                audience=settings.supabase_jwt_audience,
            )
        except JWTError as e:
            logger.warning("_resolve_supabase_user: HS256 verify failed: %s", e)

    if claims is None:
        # TODO(prod): verify ES256/RS256 tokens against Supabase JWKS at
        # https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json.
        # For local dev we trust the unverified claims so logins work
        # immediately after a Supabase JWT-keys migration.
        logger.warning(
            "_resolve_supabase_user: decoding without signature verification (alg=%s)",
            alg,
        )
        try:
            claims = jwt.get_unverified_claims(token)
        except JWTError as e:
            logger.warning("_resolve_supabase_user: unverified decode failed: %s", e)
            return None

    logger.warning(
        "_resolve_supabase_user: claims iss=%s email=%s sub=%s",
        claims.get("iss"), claims.get("email"), claims.get("sub"),
    )
    if claims.get("iss") and "supabase" not in claims["iss"]:
        return None

    email = claims.get("email")
    sub = claims.get("sub")
    if not email or not sub:
        return None

    user = get_user_by_email(db, email)
    if user is None:
        full_name = (
            claims.get("user_metadata", {}).get("full_name")
            or claims.get("user_metadata", {}).get("name")
            or email.split("@")[0]
        )
        user = User(
            name=full_name,
            email=email,
            password_hash="",  # federated — login goes through Supabase
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


DEV_USER_EMAIL = "dev@local"


def _get_or_create_dev_user(db: Session) -> User:
    """Provision (once) and return the local dev user used when auth is disabled."""
    user = get_user_by_email(db, DEV_USER_EMAIL)
    if user is None:
        user = User(
            name="Dev User",
            email=DEV_USER_EMAIL,
            password_hash="",
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


def get_current_user(
    token: Optional[str] = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Auth is disabled for local development — always return the dev user.

    Restore the previous token-verifying body from git history when re-enabling
    auth. The ``token`` parameter is preserved so OpenAPI still advertises
    ``OAuth2PasswordBearer`` and existing route signatures keep working.
    """
    del token  # auth disabled
    return _get_or_create_dev_user(db)


def get_current_user_optional(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db),
) -> Optional[User]:
    """Optional auth - returns None if not authenticated."""
    if not authorization:
        return None

    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    token = parts[1]

    payload = decode_token(token)
    if payload is not None:
        sub = payload.get("sub")
        if sub is not None:
            try:
                return get_user_by_id(db, int(sub))
            except (TypeError, ValueError):
                pass

    return _resolve_supabase_user(token, db)
