from app.core.security import verify_secret
from app.db.session import SessionLocal
from app.models import Delivery
from tests.conftest import API, BOOKING


def test_booking_returns_code_once_and_stores_only_hash(
    client,
    customer,
    booked,
):
    delivery, code = booked

    assert len(code) == 4
    assert code.isdigit()
    assert delivery["status"] == "pending"
    assert delivery["tracking_ref"].startswith("PP-")
    assert delivery["rider_id"] is None

    expected_price = round(
        500 + delivery["distance_km"] * 150,
        2,
    )

    assert delivery["price_ngn"] == expected_price

    with SessionLocal() as db:
        row = db.get(Delivery, delivery["id"])

        assert row.delivery_code_hash != code
        assert verify_secret(code, row.delivery_code_hash)

    urls = (
        f"{API}/deliveries/{delivery['id']}",
        f"{API}/deliveries",
    )

    for url in urls:
        response = client.get(url, headers=customer)

        assert "delivery_code" not in response.text
        assert "hash" not in response.text

    tracking = client.get(
        f"{API}/deliveries/{delivery['id']}/tracking",
        headers=customer,
    )

    assert "delivery_code" not in tracking.text


def test_booking_validation(client, customer):
    bad_booking = {
        **BOOKING,
        "pickup_lat": 120,
    }

    response = client.post(
        f"{API}/deliveries",
        headers=customer,
        json=bad_booking,
    )

    assert response.status_code == 422

    missing_field = {
        key: value
        for key, value in BOOKING.items()
        if key != "recipient_name"
    }

    response = client.post(
        f"{API}/deliveries",
        headers=customer,
        json=missing_field,
    )

    assert response.status_code == 422


def test_only_customers_can_book(client, admin, rider):
    admin_response = client.post(
        f"{API}/deliveries",
        headers=admin,
        json=BOOKING,
    )

    rider_response = client.post(
        f"{API}/deliveries",
        headers=rider["headers"],
        json=BOOKING,
    )

    assert admin_response.status_code == 403
    assert rider_response.status_code == 403


def test_customer_only_sees_own_deliveries(
    client,
    customer,
    customer2,
    booked,
    admin,
):
    delivery, _ = booked
    delivery_id = delivery["id"]

    assert client.get(
        f"{API}/deliveries/{delivery_id}",
        headers=customer2,
    ).status_code == 404

    assert client.get(
        f"{API}/deliveries/{delivery_id}/tracking",
        headers=customer2,
    ).status_code == 404

    assert client.post(
        f"{API}/deliveries/{delivery_id}/cancel",
        headers=customer2,
    ).status_code == 404

    customer2_deliveries = client.get(
        f"{API}/deliveries",
        headers=customer2,
    ).json()

    customer_deliveries = client.get(
        f"{API}/deliveries",
        headers=customer,
    ).json()

    assert customer2_deliveries["total"] == 0
    assert customer_deliveries["total"] == 1

    assert client.get(
        f"{API}/deliveries/{delivery_id}",
        headers=admin,
    ).status_code == 200


def test_list_filter_and_pagination(client, customer):
    delivery_ids = []

    for _ in range(3):
        response = client.post(
            f"{API}/deliveries",
            headers=customer,
            json=BOOKING,
        )

        delivery_ids.append(response.json()["id"])

    client.post(
        f"{API}/deliveries/{delivery_ids[0]}/cancel",
        headers=customer,
    )

    cancelled = client.get(
        f"{API}/deliveries?status=cancelled",
        headers=customer,
    ).json()

    assert cancelled["total"] == 1
    assert cancelled["items"][0]["id"] == delivery_ids[0]

    paginated = client.get(
        f"{API}/deliveries?page=2&page_size=2",
        headers=customer,
    ).json()

    assert paginated["total"] == 3
    assert len(paginated["items"]) == 1
    assert paginated["page"] == 2

    assert client.get(
        f"{API}/deliveries?status=bogus",
        headers=customer,
    ).status_code == 422

    assert client.get(
        f"{API}/deliveries?page_size=1000",
        headers=customer,
    ).status_code == 422


def test_missing_delivery_404(client, customer):
    response = client.get(
        f"{API}/deliveries/9999",
        headers=customer,
    )

    assert response.status_code == 404