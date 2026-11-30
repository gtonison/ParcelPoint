from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.session import get_db
from app.models import User, UserRole
from app.services.errors import AppError

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login-form", auto_error=False)


def get_current_user(token: str | None = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    user_id = decode_access_token(token) if token else None
    user = db.get(User, user_id) if user_id else None
    if not user:
        raise AppError(401, "Not authenticated")
    if not user.is_active:
        raise AppError(403, "Account is deactivated")
    return user


def require_roles(*roles: UserRole):
    def checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise AppError(403, "You do not have permission to perform this action")
        return user

    return checker


require_customer = require_roles(UserRole.customer)
require_rider = require_roles(UserRole.rider)
require_admin = require_roles(UserRole.admin)
require_any_user = get_current_user
