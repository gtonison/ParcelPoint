from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_secret, verify_secret
from app.models import User, UserRole
from app.services.errors import AppError

_DUMMY_HASH = hash_secret("dummy-password")

def create_user(
    db: Session,
    *,
    email,
    password,
    full_name,
    phone,
    role: UserRole,
) -> User:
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
    )

    db.add(user)
    db.commit()

    return user


def authenticate(
    db: Session,
    email: str,
    password: str,
) -> User:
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

    return user