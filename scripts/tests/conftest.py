import os

os.environ["DATABASE_URL"] = "sqlite:///./test_parcelpoint.db"
os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production-0123456789")
os.environ["BCRYPT_ROUNDS"] = "4" 
os.environ["BASE_FEE"] = "500"
os.environ["PRICE_PER_KM"] = "150"

import pytest 
from fastapi.testclient import TestClient  

from app.db.base import Base 
from app.db.session import SessionLocal, engine 
from app.main import app 
from app.models import UserRole 
from app.services import auth_service 

assert "test_parcelpoint" in str(engine.url), "Refusing to run tests on a non-test database"

API = "/api/v1"
PASSWORD = "Password123!"

BOOKING = {
    "pickup_address": "10 Allen Avenue, Ikeja",
    "pickup_lat": 6.6018, "pickup_lng": 3.3515,
    "dropoff_address": "5 Adeola Odeku, Victoria Island",
    "dropoff_lat": 6.4281, "dropoff_lng": 3.4219,
    "sender_name": "Ada", "sender_phone": "08011111111",
    "recipient_name": "Bola", "recipient_phone": "08022222222",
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
        return auth_service.create_user(db, email=email, password=PASSWORD, full_name=name,
                                        phone=None, role=role).id


def login(client, email):
    r = client.post(f"{API}/auth/login", json={"email": email, "password": PASSWORD})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture()
def customer(client):
    client.post(f"{API}/auth/register", json={"email": "cust@x.com", "password": PASSWORD, "full_name": "Cust"})
    return login(client, "cust@x.com")


@pytest.fixture()
def customer2(client):
    client.post(f"{API}/auth/register", json={"email": "cust2@x.com", "password": PASSWORD, "full_name": "Cust2"})
    return login(client, "cust2@x.com")


@pytest.fixture()
def admin(client):
    make_user("admin@x.com", UserRole.admin, "Admin")
    return login(client, "admin@x.com")


@pytest.fixture()
def rider(client, admin):
    r = client.post(f"{API}/admin/riders", headers=admin,
                    json={"email": "rider@x.com", "password": PASSWORD, "full_name": "Rider"})
    assert r.status_code == 201
    return {"headers": login(client, "rider@x.com"), "id": r.json()["id"]}


@pytest.fixture()
def rider2(client, admin):
    r = client.post(f"{API}/admin/riders", headers=admin,
                    json={"email": "rider2@x.com", "password": PASSWORD, "full_name": "Rider2"})
    return {"headers": login(client, "rider2@x.com"), "id": r.json()["id"]}


@pytest.fixture()
def booked(client, customer):
    """A freshly booked delivery: (delivery_json, code)."""
    r = client.post(f"{API}/deliveries", headers=customer, json=BOOKING)
    assert r.status_code == 201, r.text
    body = r.json()
    return body, body["delivery_code"]


@pytest.fixture()
def in_transit(client, admin, rider, booked):
    d, code = booked
    client.post(f"{API}/admin/deliveries/{d['id']}/assign", headers=admin, json={"rider_id": rider["id"]})
    for s in ("picked_up", "in_transit"):
        r = client.patch(f"{API}/rider/deliveries/{d['id']}/status", headers=rider["headers"], json={"status": s})
        assert r.status_code == 200, r.text
    return d, code
