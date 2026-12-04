import jwt

from app.core.config import settings
from tests.conftest import API, PASSWORD


def test_register_and_login(client):
    response = client.post(
        f"{API}/auth/register",
        json={
            "email": "New@X.com",
            "password": PASSWORD,
            "full_name": "N",
        },
    )

    assert response.status_code == 201
    assert response.json()["role"] == "customer"
    assert response.json()["email"] == "new@x.com"
    assert "hashed_password" not in response.json()

    response = client.post(
        f"{API}/auth/login",
        json={
            "email": "new@x.com",
            "password": PASSWORD,
        },
    )

    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"


def test_duplicate_email_409(client, customer):
    response = client.post(
        f"{API}/auth/register",
        json={
            "email": "cust@x.com",
            "password": PASSWORD,
            "full_name": "C",
        },
    )

    assert response.status_code == 409


def test_cannot_self_assign_role(client):
    response = client.post(
        f"{API}/auth/register",
        json={
            "email": "h@x.com",
            "password": PASSWORD,
            "full_name": "H",
            "role": "admin",
        },
    )

    assert response.status_code == 422


def test_weak_password_and_bad_email_rejected(client):
    weak_password = client.post(
        f"{API}/auth/register",
        json={
            "email": "a@x.com",
            "password": "short",
            "full_name": "A",
        },
    )

    bad_email = client.post(
        f"{API}/auth/register",
        json={
            "email": "nope",
            "password": PASSWORD,
            "full_name": "A",
        },
    )

    assert weak_password.status_code == 422
    assert bad_email.status_code == 422


def test_wrong_password_401(client, customer):
    response = client.post(
        f"{API}/auth/login",
        json={
            "email": "cust@x.com",
            "password": "wrongpassword",
        },
    )

    assert response.status_code == 401


def test_me_requires_valid_token(client, customer):
    assert client.get(f"{API}/auth/me").status_code == 401

    invalid_token = client.get(
        f"{API}/auth/me",
        headers={"Authorization": "Bearer garbage"},
    )

    assert invalid_token.status_code == 401

    response = client.get(
        f"{API}/auth/me",
        headers=customer,
    )

    assert response.status_code == 200
    assert response.json()["email"] == "cust@x.com"


def test_expired_or_forged_token_rejected(client, customer):
    forged = jwt.encode(
        {"sub": "1"},
        "another-secret",
        algorithm=settings.JWT_ALGORITHM,
    )

    forged_response = client.get(
        f"{API}/auth/me",
        headers={"Authorization": f"Bearer {forged}"},
    )

    assert forged_response.status_code == 401

    expired = jwt.encode(
        {"sub": "1", "exp": 1},
        settings.SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )

    expired_response = client.get(
        f"{API}/auth/me",
        headers={"Authorization": f"Bearer {expired}"},
    )

    assert expired_response.status_code == 401


def test_deactivated_rider_cannot_login_or_use_token(
    client,
    admin,
    rider,
):
    response = client.patch(
        f"{API}/admin/riders/{rider['id']}",
        headers=admin,
        json={"is_active": False},
    )

    assert response.status_code == 200

    response = client.get(
        f"{API}/auth/me",
        headers=rider["headers"],
    )

    assert response.status_code == 403

    response = client.post(
        f"{API}/auth/login",
        json={
            "email": "rider@x.com",
            "password": PASSWORD,
        },
    )

    assert response.status_code == 403


def test_role_permissions(client, customer, rider, admin):
    assert client.get(
        f"{API}/admin/stats",
        headers=customer,
    ).status_code == 403

    assert client.get(
        f"{API}/admin/stats",
        headers=rider["headers"],
    ).status_code == 403

    assert client.get(
        f"{API}/admin/stats",
    ).status_code == 401

    assert client.get(
        f"{API}/rider/deliveries",
        headers=customer,
    ).status_code == 403

    assert client.get(
        f"{API}/rider/deliveries",
        headers=admin,
    ).status_code == 403

    assert client.get(
        f"{API}/deliveries",
        headers=rider["headers"],
    ).status_code == 403

    response = client.post(
        f"{API}/admin/riders",
        headers=customer,
        json={
            "email": "z@x.com",
            "password": PASSWORD,
            "full_name": "Z",
        },
    )

    assert response.status_code == 403