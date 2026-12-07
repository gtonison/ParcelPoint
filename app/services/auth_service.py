import hashlib
import logging
import secrets

from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_secret, verify_secret

from app.models import User, UserRole

from app.services.errors import AppError
from app.services.email_service import send_verification_email


logger = logging.getLogger(__name__)

_DUMMY_HASH = hash_secret("dummy-password")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def hash_verification_token(token: str) -> str:
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


def issue_verification_token(
    db: Session,
    user: User,
) -> str:

    token = secrets.token_urlsafe(32)

    user.email_verification_token_hash = (
        hash_verification_token(token)
    )

    user.email_verification_expires_at = (
        utcnow()
        + timedelta(
            minutes=settings.EMAIL_VERIFICATION_EXPIRE_MINUTES
        )
    )

    db.commit()

    return token


def create_user(
    db: Session,
    *,
    email,
    password,
    full_name,
    phone,
    role: UserRole,
    require_email_verification: bool = False,
) -> User:

    email = str(email).strip().lower()

    existing_user = db.scalar(
        select(User).where(User.email == email)
    )

    if existing_user:
        raise AppError(409, "Email already registered")

    user = User(
        email=email,
        hashed_password=hash_secret(password),
        full_name=full_name,
        phone=phone,
        role=role,
        is_verified=not require_email_verification,
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)

    except Exception:
        db.rollback()
        raise

    if require_email_verification:

        token = issue_verification_token(db, user)

        try:
            send_verification_email(
                email=user.email,
                full_name=user.full_name,
                token=token,
            )

        except Exception:

            logger.exception(
                "Failed to send verification email"
            )

    return user


def verify_email(
    db: Session,
    token: str,
) -> User:

    token_hash = hash_verification_token(token)

    user = db.scalar(
        select(User).where(
            User.email_verification_token_hash == token_hash
        )
    )

    if not user:
        raise AppError(
            400,
            "Invalid or expired verification link",
        )

    if user.is_verified:
        raise AppError(400, "Email already verified")

    expires_at = user.email_verification_expires_at

    if not expires_at:
        raise AppError(400, "Invalid verification link")

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(
            tzinfo=timezone.utc
        )

    if expires_at <= utcnow():

        user.email_verification_token_hash = None
        user.email_verification_expires_at = None

        db.commit()

        raise AppError(400, "Verification link has expired")

    user.is_verified = True
    user.email_verified_at = utcnow()

    user.email_verification_token_hash = None
    user.email_verification_expires_at = None

    db.commit()
    db.refresh(user)

    return user


def resend_verification(
    db: Session,
    email: str,
) -> None:

    email = email.strip().lower()

    user = db.scalar(
        select(User).where(User.email == email)
    )

    if not user or user.is_verified or not user.is_active:
        return

    token = issue_verification_token(db, user)

    send_verification_email(
        email=user.email,
        full_name=user.full_name,
        token=token,
    )


def authenticate(
    db: Session,
    email: str,
    password: str,
) -> User:

    email = email.strip().lower()

    user = db.scalar(
        select(User).where(User.email == email)
    )

    password_is_valid = verify_secret(
        password,
        user.hashed_password if user else _DUMMY_HASH,
    )

    if not user or not password_is_valid:
        raise AppError(401, "Incorrect email or password")

    if not user.is_active:
        raise AppError(403, "Account is deactivated")

    if not user.is_verified:
        raise AppError(
            403,
            "Please verify your email before logging in",
        )

    return user