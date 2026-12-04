import math
from decimal import ROUND_HALF_UP, Decimal

from app.core.config import settings


EARTH_RADIUS_KM = 6371.0088


def haversine_km(
    lat1: float,
    lng1: float,
    lat2: float,
    lng2: float,
) -> float:
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)

    dphi = p2 - p1
    dlmb = math.radians(lng2 - lng1)

    a = (
        math.sin(dphi / 2) ** 2
        + math.cos(p1)
        * math.cos(p2)
        * math.sin(dlmb / 2) ** 2
    )

    return 2 * EARTH_RADIUS_KM * math.asin(
        min(1.0, math.sqrt(a))
    )


def money(value: float | Decimal) -> float:
    return float(
        Decimal(str(value)).quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP,
        )
    )


def calculate_price(distance_km: float) -> float:
    total = (
        Decimal(str(settings.BASE_FEE))
        + Decimal(str(distance_km))
        * Decimal(str(settings.PRICE_PER_KM))
    )

    return money(total)


def quote(
    pickup_lat,
    pickup_lng,
    dropoff_lat,
    dropoff_lng,
) -> dict:
    distance = round(
        haversine_km(
            pickup_lat,
            pickup_lng,
            dropoff_lat,
            dropoff_lng,
        ),
        3,
    )

    return {
        "distance_km": distance,
        "base_fee": settings.BASE_FEE,
        "price_per_km": settings.PRICE_PER_KM,
        "price_ngn": calculate_price(distance),
    }