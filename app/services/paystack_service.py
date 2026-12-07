import httpx

from app.core.config import settings
from app.services.errors import AppError


PAYSTACK_BASE_URL = "https://api.paystack.co"


def _get_headers() -> dict:
    if not settings.PAYSTACK_SECRET_KEY:
        raise AppError(
            503,
            "Paystack is not configured",
        )

    return {
        "Authorization": f"Bearer {settings.PAYSTACK_SECRET_KEY}",
        "Content-Type": "application/json",
    }


def initialize_transaction(
    *,
    email: str,
    amount_kobo: int,
    reference: str,
    metadata: dict | None = None,
) -> dict:
    if amount_kobo <= 0:
        raise AppError(400, "Payment amount must be positive")

    payload = {
        "email": email,
        "amount": amount_kobo,
        "currency": "NGN",
        "reference": reference,
        "metadata": metadata or {},
    }

    if settings.PAYSTACK_CALLBACK_URL:
        payload["callback_url"] = settings.PAYSTACK_CALLBACK_URL

    try:
        response = httpx.post(
            f"{PAYSTACK_BASE_URL}/transaction/initialize",
            headers=_get_headers(),
            json=payload,
            timeout=settings.PAYSTACK_TIMEOUT_SECONDS,
        )

        response.raise_for_status()
        result = response.json()

    except httpx.TimeoutException:
        raise AppError(504, "Paystack request timed out")

    except httpx.HTTPError:
        raise AppError(502, "Could not connect to Paystack")

    except ValueError:
        raise AppError(502, "Invalid response from Paystack")

    if not result.get("status") or not result.get("data"):
        raise AppError(
            502,
            result.get("message", "Could not initialize payment"),
        )

    data = result["data"]

    required_fields = (
        "authorization_url",
        "access_code",
        "reference",
    )

    if not all(data.get(field) for field in required_fields):
        raise AppError(502, "Incomplete response from Paystack")

    return data


def verify_transaction(reference: str) -> dict:
    if not reference:
        raise AppError(400, "Payment reference is required")

    try:
        response = httpx.get(
            f"{PAYSTACK_BASE_URL}/transaction/verify/{reference}",
            headers=_get_headers(),
            timeout=settings.PAYSTACK_TIMEOUT_SECONDS,
        )

        response.raise_for_status()
        result = response.json()

    except httpx.TimeoutException:
        raise AppError(504, "Paystack verification timed out")

    except httpx.HTTPError:
        raise AppError(502, "Could not verify payment with Paystack")

    except ValueError:
        raise AppError(502, "Invalid response from Paystack")

    if not result.get("status") or not result.get("data"):
        raise AppError(
            400,
            result.get("message", "Payment verification failed"),
        )

    return result["data"]