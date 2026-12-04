import getpass
import os
import sys

from pydantic import EmailStr, TypeAdapter, ValidationError

from app.db.session import SessionLocal
from app.models import UserRole
from app.services import auth_service
from app.services.errors import AppError


def main() -> int:
    email = (
        os.getenv("ADMIN_EMAIL")
        or input("Admin email: ")
    ).strip().lower()

    name = (
        os.getenv("ADMIN_NAME")
        or input("Full name: ").strip()
    )

    password = (
        os.getenv("ADMIN_PASSWORD")
        or getpass.getpass("Password (min 8 chars): ")
    )

    try:
        email = TypeAdapter(EmailStr).validate_python(email).lower()

    except ValidationError as error:
        print(f"Invalid email: {error.errors()[0]['msg']}")
        return 1

    if len(password) < 8:
        print("Password must be at least 8 characters.")
        return 1

    with SessionLocal() as db:
        try:
            user = auth_service.create_user(
                db,
                email=email,
                password=password,
                full_name=name,
                phone=None,
                role=UserRole.admin,
            )

        except AppError as error:
            print(f"Error: {error.detail}")
            return 1

    print(f"Admin created: {user.email} (id={user.id})")

    return 0


if __name__ == "__main__":
    sys.exit(main())