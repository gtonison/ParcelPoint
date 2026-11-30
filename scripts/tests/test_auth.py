import jwt

from app.core.config import settings
from tests.conftest import API, PASSWORD


def test_register_and_login(client):
    r = client.post(f"{API}/auth/register", json={"email": "New@X.com", "password": PASSWORD, "full_name": "N"})
    assert r.status_code == 201
    assert r.json()["role"] == "customer" and r.json()["email"] == "new@x.com"
    assert "hashed_password" not in r.json()
    r = client.post(f"{API}/auth/login", json={"email": "new@x.com", "password": PASSWORD})
    assert r.status_code == 200 and r.json()["token_type"] == "bearer"


def test_duplicate_email_409(client, customer):
    r = client.post(f"{API}/auth/register", json={"email": "cust@x.com", "password": PASSWORD, "full_name": "C"})
    assert r.status_code == 409


def test_cannot_self_assign_role(client):
    r = client.post(f"{API}/auth/register",
                    json={"email": "h@x.com", "password": PASSWORD, "full_name": "H", "role": "admin"})
    assert r.status_code == 422


def test_weak_password_and_bad_email_rejected(client):
    assert client.post(f"{API}/auth/register", json={"email": "a@x.com", "password": "short", "full_name": "A"}).status_code == 422
    assert client.post(f"{API}/auth/register", json={"email": "nope", "password": PASSWORD, "full_name": "A"}).status_code == 422


def test_wrong_password_401(client, customer):
    r = client.post(f"{API}/auth/login", json={"email": "cust@x.com", "password": "wrongpassword"})
    assert r.status_code == 401


def test_me_requires_valid_token(client, customer):
    assert client.get(f"{API}/auth/me").status_code == 401
    assert client.get(f"{API}/auth/me", headers={"Authorization": "Bearer garbage"}).status_code == 401
    r = client.get(f"{API}/auth/me", headers=customer)
    assert r.status_code == 200 and r.json()["email"] == "cust@x.com"


def test_expired_or_forged_token_rejected(client, customer):
    forged = jwt.encode({"sub": "1"}, "another-secret", algorithm=settings.JWT_ALGORITHM)
    assert client.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {forged}"}).status_code == 401
    expired = jwt.encode({"sub": "1", "exp": 1}, settings.SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    assert client.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {expired}"}).status_code == 401


def test_deactivated_rider_cannot_login_or_use_token(client, admin, rider):
    assert client.patch(f"{API}/admin/riders/{rider['id']}", headers=admin, json={"is_active": False}).status_code == 200
    assert client.get(f"{API}/auth/me", headers=rider["headers"]).status_code == 403
    r = client.post(f"{API}/auth/login", json={"email": "rider@x.com", "password": PASSWORD})
    assert r.status_code == 403


def test_role_permissions(client, customer, rider, admin):
    assert client.get(f"{API}/admin/stats", headers=customer).status_code == 403
    assert client.get(f"{API}/admin/stats", headers=rider["headers"]).status_code == 403
    assert client.get(f"{API}/admin/stats").status_code == 401
    assert client.get(f"{API}/rider/deliveries", headers=customer).status_code == 403
    assert client.get(f"{API}/rider/deliveries", headers=admin).status_code == 403
    assert client.get(f"{API}/deliveries", headers=rider["headers"]).status_code == 403
    assert client.post(f"{API}/admin/riders", headers=customer,
                       json={"email": "z@x.com", "password": PASSWORD, "full_name": "Z"}).status_code == 403
