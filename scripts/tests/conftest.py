import os

os.environ["DATABASE_URL"] = "sqlite:///./test_parcelpoint.db"
os.environ.setdefault(
    "SECRET_KEY",
    "test-secret-key-not-for-production-0123456789",
)
os.environ["BCRYPT_ROUNDS"] = "4"
os.environ["BASE_FEE"] = "500"
os.environ["PRICE_PER_KM"] = "150"

import pytest
from fastapi.testclient import TestClient

from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.main import app
from app.models import Payment, PaymentStatus, UserRole
from app.services import auth_service


assert "test_parcelpoint" in str(engine.url), (
    "Refusing to run tests on a non-test database"
)


API = "/api/v1"
PASSWORD = "Password123!"

BOOKING = {
    "pickup_address": "10 Allen Avenue, Ikeja",
    "pickup_lat": 6.6018,
    "pickup_lng": 3.3515,
    "dropoff_address": "5 Adeola Odeku, Victoria Island",
    "dropoff_lat": 6.4281,
    "dropoff_lng": 3.4219,
    "sender_name": "Ada",
    "sender_phone": "08011111111",
    "recipient_name": "Bola",
    "recipient_phone": "08022222222",
    "parcel_description": "Documents",
}


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)

    yield

    Base.metadata.drop_all(engine)


@pytest.fixture()
def client():
    return TestClient(app)


def make_user(email, role, name="User"):
    with SessionLocal() as db:
        user = auth_service.create_user(
            db,
            email=email,
            password=PASSWORD,
            full_name=name,
            phone=None,
            role=role,
        )

        return user.id


def login(client, email):
    response = client.post(
        f"{API}/auth/login",
        json={
            "email": email,
            "password": PASSWORD,
        },
    )

    assert response.status_code == 200, response.text

    token = response.json()["access_token"]

    return {
        "Authorization": f"Bearer {token}"
    }


@pytest.fixture()
def customer(client):
    client.post(
        f"{API}/auth/register",
        json={
            "email": "cust@x.com",
            "password": PASSWORD,
            "full_name": "Cust",
        },
    )

    return login(client, "cust@x.com")


@pytest.fixture()
def customer2(client):
    client.post(
        f"{API}/auth/register",
        json={
            "email": "cust2@x.com",
            "password": PASSWORD,
            "full_name": "Cust2",
        },
    )

    return login(client, "cust2@x.com")


@pytest.fixture()
def admin(client):
    make_user(
        "admin@x.com",
        UserRole.admin,
        "Admin",
    )

    return login(client, "admin@x.com")


@pytest.fixture()
def rider(client, admin):
    response = client.post(
        f"{API}/admin/riders",
        headers=admin,
        json={
            "email": "rider@x.com",
            "password": PASSWORD,
            "full_name": "Rider",
        },
    )

    assert response.status_code == 201

    return {
        "headers": login(client, "rider@x.com"),
        "id": response.json()["id"],
    }


@pytest.fixture()
def rider2(client, admin):
    response = client.post(
        f"{API}/admin/riders",
        headers=admin,
        json={
            "email": "rider2@x.com",
            "password": PASSWORD,
            "full_name": "Rider2",
        },
    )

    return {
        "headers": login(client, "rider2@x.com"),
        "id": response.json()["id"],
    }


@pytest.fixture()
def booked(client, customer):
    response = client.post(
        f"{API}/deliveries",
        headers=customer,
        json=BOOKING,
    )

    assert response.status_code == 201, response.text

    body = response.json()

    return body, body["delivery_code"]


@pytest.fixture()
def in_transit(client, admin, rider, booked):
    delivery, code = booked

    with SessionLocal() as db:
        payment = Payment(
            delivery_id=delivery["id"],
            customer_id=delivery["customer_id"],
            reference=f"TEST-{delivery['id']}",
            amount_kobo=round(delivery["price_ngn"] * 100),
            currency="NGN",
            status=PaymentStatus.successful,
            gateway="paystack",
        )

        db.add(payment)
        db.commit()

    response = client.post(
        f"{API}/admin/deliveries/{delivery['id']}/assign",
        headers=admin,
        json={"rider_id": rider["id"]},
    )

    assert response.status_code == 200, response.text

    for status in ("picked_up", "in_transit"):
        response = client.patch(
            f"{API}/rider/deliveries/{delivery['id']}/status",
            headers=rider["headers"],
            json={"status": status},
        )

        assert response.status_code == 200, response.text

    return delivery, code