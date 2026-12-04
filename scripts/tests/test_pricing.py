import pytest

from app.services import pricing
from tests.conftest import API


def test_haversine_known_distances():
    assert pricing.haversine_km(6.5, 3.3, 6.5, 3.3) == 0

    assert pricing.haversine_km(
        0, 0, 1, 0
    ) == pytest.approx(111.19, abs=0.1)

    assert pricing.haversine_km(
        51.5074,
        -0.1278,
        48.8566,
        2.3522,
    ) == pytest.approx(343.5, abs=1.5)


def test_price_formula_and_rounding():
    assert pricing.calculate_price(0) == 500.0
    assert pricing.calculate_price(10) == 2000.0
    assert pricing.calculate_price(3.333) == 999.95


def test_quote_endpoint(client, customer):
    body = {
        "pickup_lat": 6.6018,
        "pickup_lng": 3.3515,
        "dropoff_lat": 6.4281,
        "dropoff_lng": 3.4219,
    }

    response = client.post(
        f"{API}/deliveries/quote",
        headers=customer,
        json=body,
    )

    assert response.status_code == 200

    quote = response.json()

    assert 15 < quote["distance_km"] < 25

    assert quote["price_ngn"] == pytest.approx(
        500 + quote["distance_km"] * 150,
        abs=0.01,
    )

    assert quote["currency"] == "NGN"


@pytest.mark.parametrize(
    "field, value",
    [
        ("pickup_lat", 91),
        ("pickup_lat", -91),
        ("dropoff_lng", 181),
        ("dropoff_lng", -181),
    ],
)
def test_quote_rejects_invalid_coordinates(
    client,
    customer,
    field,
    value,
):
    body = {
        "pickup_lat": 6.6,
        "pickup_lng": 3.3,
        "dropoff_lat": 6.4,
        "dropoff_lng": 3.4,
        field: value,
    }

    response = client.post(
        f"{API}/deliveries/quote",
        headers=customer,
        json=body,
    )

    assert response.status_code == 422


def test_quote_requires_auth(client):
    response = client.post(
        f"{API}/deliveries/quote",
        json={},
    )

    assert response.status_code == 401