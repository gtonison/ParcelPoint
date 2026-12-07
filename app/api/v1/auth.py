from fastapi import APIRouter, Depends, Query
from fastapi.responses import HTMLResponse
from fastapi.security import OAuth2PasswordRequestForm

from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.security import create_access_token
from app.db.session import get_db

from app.models import User, UserRole

from app.schemas.user import (
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserOut,
    ResendVerificationRequest,
)

from app.services import auth_service

router = APIRouter(
    prefix="/auth",
    tags=["Auth"],
)


@router.post(
    "/register",
    response_model=UserOut,
    status_code=201,
)
def register(
    data: RegisterRequest,
    db: Session = Depends(get_db),
):

    return auth_service.create_user(
        db,
        email=data.email,
        password=data.password,
        full_name=data.full_name,
        phone=data.phone,
        role=UserRole.customer,
        require_email_verification=True,
    )


@router.get(
    "/verify-email",
    response_class=HTMLResponse,
)
def verify_email(
    token: str = Query(...),
    db: Session = Depends(get_db),
):

    auth_service.verify_email(db, token)

    return """
    <html>
        <body style="
            font-family: Arial;
            text-align: center;
            padding: 60px;
        ">

            <h1 style="color: green;">
                Email Verified Successfully!
            </h1>

            <p>
                Your ParcelPoint account has been verified.
            </p>

            <p>
                You can now log in to your account.
            </p>

        </body>
    </html>
    """


@router.post("/resend-verification")
def resend_verification(
    data: ResendVerificationRequest,
    db: Session = Depends(get_db),
):

    auth_service.resend_verification(
        db,
        data.email,
    )

    return {
        "message": (
            "If the account exists and requires verification, "
            "a verification email will be sent."
        )
    }


@router.post(
    "/login",
    response_model=TokenResponse,
)
def login(
    data: LoginRequest,
    db: Session = Depends(get_db),
):

    user = auth_service.authenticate(
        db,
        data.email,
        data.password,
    )

    return TokenResponse(
        access_token=create_access_token(user.id)
    )


@router.post(
    "/login-form",
    response_model=TokenResponse,
    include_in_schema=False,
)
def login_form(
    form: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):

    email = form.username.strip().lower()

    user = auth_service.authenticate(
        db,
        email,
        form.password,
    )

    return TokenResponse(
        access_token=create_access_token(user.id)
    )


@router.get(
    "/me",
    response_model=UserOut,
)
def me(
    user: User = Depends(get_current_user),
):

    return user