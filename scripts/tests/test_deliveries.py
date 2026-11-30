from app.core.security import verify_secret
from app.db.session import SessionLocal
from app.models import Delivery
from tests.conftest import API, BOOKING


def test_booking_returns_code_once_and_stores_only_hash(client, customer, booked):
    d, code = booked
    assert len(code) == 4 and code.isdigit()
    assert d["status"] == "pending" and d["tracking_ref"].startswith("PP-") and d["rider_id"] is None
    assert d["price_ngn"] == round(500 + d["distance_km"] * 150, 2)
    with SessionLocal() as db:
        row = db.get(Delivery, d["id"])
        assert row.delivery_code_hash != code and verify_secret(code, row.delivery_code_hash)
    for url in (f"{API}/deliveries/{d['id']}", f"{API}/deliveries"):
        text = client.get(url, headers=customer).text
        assert "delivery_code" not in text and "hash" not in text
    assert "delivery_code" not in client.get(f"{API}/deliveries/{d['id']}/tracking", headers=customer).text


def test_booking_validation(client, customer):
    bad = {**BOOKING, "pickup_lat": 120}
    assert client.post(f"{API}/deliveries", headers=customer, json=bad).status_code == 422
    missing = {k: v for k, v in BOOKING.items() if k != "recipient_name"}
    assert client.post(f"{API}/deliveries", headers=customer, json=missing).status_code == 422


def test_only_customers_can_book(client, admin, rider):
    assert client.post(f"{API}/deliveries", headers=admin, json=BOOKING).status_code == 403
    assert client.post(f"{API}/deliveries", headers=rider["headers"], json=BOOKING).status_code == 403


def test_customer_only_sees_own_deliveries(client, customer, customer2, booked, admin):
    d, _ = booked
    assert client.get(f"{API}/deliveries/{d['id']}", headers=customer2).status_code == 404
    assert client.get(f"{API}/deliveries/{d['id']}/tracking", headers=customer2).status_code == 404
    assert client.post(f"{API}/deliveries/{d['id']}/cancel", headers=customer2).status_code == 404
    assert client.get(f"{API}/deliveries", headers=customer2).json()["total"] == 0
    assert client.get(f"{API}/deliveries", headers=customer).json()["total"] == 1
    assert client.get(f"{API}/deliveries/{d['id']}", headers=admin).status_code == 200


def test_list_filter_and_pagination(client, customer):
    ids = [client.post(f"{API}/deliveries", headers=customer, json=BOOKING).json()["id"] for _ in range(3)]
    client.post(f"{API}/deliveries/{ids[0]}/cancel", headers=customer)
    r = client.get(f"{API}/deliveries?status=cancelled", headers=customer).json()
    assert r["total"] == 1 and r["items"][0]["id"] == ids[0]
    r = client.get(f"{API}/deliveries?page=2&page_size=2", headers=customer).json()
    assert r["total"] == 3 and len(r["items"]) == 1 and r["page"] == 2
    assert client.get(f"{API}/deliveries?status=bogus", headers=customer).status_code == 422
    assert client.get(f"{API}/deliveries?page_size=1000", headers=customer).status_code == 422


def test_missing_delivery_404(client, customer):
    assert client.get(f"{API}/deliveries/9999", headers=customer).status_code == 404
