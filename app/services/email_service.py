import html
from urllib.parse import urlencode

import httpx

from app.core.config import settings


RESEND_API_URL = "https://api.resend.com/emails"


def send_verification_email(
    email: str,
    full_name: str,
    token: str,
) -> None:

    if not settings.RESEND_API_KEY:
        raise RuntimeError("Resend API key is not configured")

    verification_url = (
        f"{settings.BACKEND_PUBLIC_URL.rstrip('/')}"
        f"{settings.API_PREFIX}/auth/verify-email?"
        f"{urlencode({'token': token})}"
    )

    safe_name = html.escape(full_name)
    safe_url = html.escape(verification_url, quote=True)

    payload = {
        "from": settings.MAIL_FROM,
        "to": [email],
        "subject": "Verify Your ParcelPoint Account",
        "text": f"""
Hello {full_name},

Welcome to ParcelPoint!

Please verify your email address using this link:

{verification_url}

This link expires in
{settings.EMAIL_VERIFICATION_EXPIRE_MINUTES} minutes.

If you did not create this account, ignore this email.

ParcelPoint Team
""",
        "html": f"""
        <html>
        <body style="font-family: Arial, sans-serif;">

            <h2>Welcome to ParcelPoint!</h2>

            <p>Hello {safe_name},</p>

            <p>
                Thank you for registering with ParcelPoint.
            </p>

            <p>
                Please verify your email address by clicking below.
            </p>

            <a href="{safe_url}"
               style="
                   background:#1769ff;
                   color:white;
                   padding:14px 24px;
                   text-decoration:none;
                   border-radius:6px;
                   display:inline-block;
               ">
                Verify My Email
            </a>

            <p>
                This link expires in
                {settings.EMAIL_VERIFICATION_EXPIRE_MINUTES} minutes.
            </p>

            <p>
                If you did not create this account,
                you can ignore this email.
            </p>

            <p>ParcelPoint Team</p>

        </body>
        </html>
        """,
    }

    try:
        response = httpx.post(
            RESEND_API_URL,
            headers={
                "Authorization": f"Bearer {settings.RESEND_API_KEY}",
                "Content-Type": "application/json",
            },
            json=payload,
            timeout=20,
        )

        response.raise_for_status()

    except httpx.TimeoutException as exc:
        raise RuntimeError("Resend email request timed out") from exc

    except httpx.HTTPStatusError as exc:
        raise RuntimeError(
            f"Resend rejected the email: {exc.response.text}"
        ) from exc

    except httpx.HTTPError as exc:
        raise RuntimeError("Could not connect to Resend") from exc