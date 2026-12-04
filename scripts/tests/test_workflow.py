import pytest

from tests.conftest import API


def assign(client, admin, delivery_id, rider_id):
    return client.post(
        f"{API}/admin/deliveries/{delivery_id}/assign",
        headers=admin,
        json={"rider_id": rider_id},
    )


def set_status(client, rider, delivery_id, status, note=None):
    body = {"status": status}

    if note:
        body["note"] = note

    return client.patch(
        f"{API}/rider/deliveries/{delivery_id}/status",
        headers=rider["headers"],
        json=body,
    )


def test_admin_assigns_rider(client, admin, rider, booked):
    delivery, _ = booked

    response = assign(
        client,
        admin,
        delivery["id"],
        rider["id"],
    )

    assert response.status_code == 200
    assert response.json()["status"] == "assigned"
    assert response.json()["rider_id"] == rider["id"]


def test_assign_errors(client, admin, rider, customer, booked):
    delivery, _ = booked
    delivery_id = delivery["id"]

    assert assign(client, admin, delivery_id, 9999).status_code == 404
    assert assign(client, admin, delivery_id, 1).status_code == 404
    assert assign(client, admin, 9999, rider["id"]).status_code == 404

    assert assign(
        client,
        customer,
        delivery_id,
        rider["id"],
    ).status_code == 403

    assert assign(
        client,
        admin,
        delivery_id,
        rider["id"],
    ).status_code == 200

    assert assign(
        client,
        admin,
        delivery_id,
        rider["id"],
    ).status_code == 409


def test_cannot_assign_inactive_rider(client, admin, rider, booked):
    delivery, _ = booked

    client.patch(
        f"{API}/admin/riders/{rider['id']}",
        headers=admin,
        json={"is_active": False},
    )

    response = assign(
        client,
        admin,
        delivery["id"],
        rider["id"],
    )

    assert response.status_code == 409


def test_full_happy_path_and_tracking_history(
    client,
    admin,
    rider,
    customer,
    booked,
):
    delivery, code = booked
    delivery_id = delivery["id"]

    assign(client, admin, delivery_id, rider["id"])

    assert set_status(
        client,
        rider,
        delivery_id,
        "picked_up",
    ).status_code == 200

    assert set_status(
        client,
        rider,
        delivery_id,
        "in_transit",
    ).status_code == 200

    response = client.post(
        f"{API}/rider/deliveries/{delivery_id}/verify-code",
        headers=rider["headers"],
        json={"code": code},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "delivered"

    tracking = client.get(
        f"{API}/deliveries/{delivery_id}/tracking",
        headers=customer,
    ).json()

    assert tracking["status"] == "delivered"

    path = [
        (event["previous_status"], event["new_status"])
        for event in tracking["events"]
    ]

    assert path == [
        (None, "pending"),
        ("pending", "assigned"),
        ("assigned", "picked_up"),
        ("picked_up", "in_transit"),
        ("in_transit", "delivered"),
    ]

    assert all(
        event["changed_by_id"] and event["created_at"]
        for event in tracking["events"]
    )

    assert (
        tracking["events"][1]["changed_by_id"]
        != tracking["events"][2]["changed_by_id"]
    )


def test_cannot_pick_up_before_assignment(client, rider, booked):
    delivery, _ = booked

    response = set_status(
        client,
        rider,
        delivery["id"],
        "picked_up",
    )

    assert response.status_code == 404


def test_cannot_skip_steps(client, admin, rider, booked):
    delivery, _ = booked
    delivery_id = delivery["id"]

    assign(client, admin, delivery_id, rider["id"])

    assert set_status(
        client,
        rider,
        delivery_id,
        "in_transit",
    ).status_code == 409

    assert set_status(
        client,
        rider,
        delivery_id,
        "failed",
        "x",
    ).status_code == 409

    set_status(client, rider, delivery_id, "picked_up")

    assert set_status(
        client,
        rider,
        delivery_id,
        "picked_up",
    ).status_code == 409


def test_riders_cannot_set_delivered_or_arbitrary_status(
    client,
    admin,
    rider,
    booked,
):
    delivery, _ = booked

    assign(client, admin, delivery["id"], rider["id"])

    for status in (
        "delivered",
        "cancelled",
        "pending",
        "assigned",
        "nonsense",
    ):
        response = set_status(
            client,
            rider,
            delivery["id"],
            status,
        )

        assert response.status_code == 422


def test_failed_requires_reason_and_is_terminal(
    client,
    in_transit,
    rider,
):
    delivery, code = in_transit
    delivery_id = delivery["id"]

    assert set_status(
        client,
        rider,
        delivery_id,
        "failed",
    ).status_code == 422

    response = set_status(
        client,
        rider,
        delivery_id,
        "failed",
        "Recipient unreachable",
    )

    assert response.status_code == 200
    assert response.json()["status"] == "failed"

    assert set_status(
        client,
        rider,
        delivery_id,
        "in_transit",
    ).status_code == 409

    response = client.post(
        f"{API}/rider/deliveries/{delivery_id}/verify-code",
        headers=rider["headers"],
        json={"code": code},
    )

    assert response.status_code == 409


def test_failure_reason_recorded_in_tracking(
    client,
    in_transit,
    rider,
    customer,
):
    delivery, _ = in_transit

    set_status(
        client,
        rider,
        delivery["id"],
        "failed",
        "Wrong address",
    )

    tracking = client.get(
        f"{API}/deliveries/{delivery['id']}/tracking",
        headers=customer,
    ).json()

    event = tracking["events"][-1]

    assert event["new_status"] == "failed"
    assert event["note"] == "Wrong address"


@pytest.mark.parametrize(
    "assigned_first",
    [False, True],
)
def test_customer_can_cancel_pending_or_assigned(
    client,
    admin,
    rider,
    customer,
    booked,
    assigned_first,
):
    delivery, _ = booked
    delivery_id = delivery["id"]

    if assigned_first:
        assign(client, admin, delivery_id, rider["id"])

    response = client.post(
        f"{API}/deliveries/{delivery_id}/cancel",
        headers=customer,
    )

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"

    assert client.post(
        f"{API}/deliveries/{delivery_id}/cancel",
        headers=customer,
    ).status_code == 409


@pytest.mark.parametrize(
    "status",
    ["picked_up", "in_transit"],
)
def test_customer_cannot_cancel_after_pickup(
    client,
    admin,
    rider,
    customer,
    booked,
    status,
):
    delivery, _ = booked
    delivery_id = delivery["id"]

    assign(client, admin, delivery_id, rider["id"])

    set_status(
        client,
        rider,
        delivery_id,
        "picked_up",
    )

    if status == "in_transit":
        set_status(
            client,
            rider,
            delivery_id,
            "in_transit",
        )

    response = client.post(
        f"{API}/deliveries/{delivery_id}/cancel",
        headers=customer,
    )

    assert response.status_code == 409


def test_cannot_cancel_delivered(
    client,
    in_transit,
    rider,
    customer,
):
    delivery, code = in_transit
    delivery_id = delivery["id"]

    client.post(
        f"{API}/rider/deliveries/{delivery_id}/verify-code",
        headers=rider["headers"],
        json={"code": code},
    )

    response = client.post(
        f"{API}/deliveries/{delivery_id}/cancel",
        headers=customer,
    )

    assert response.status_code == 409


def test_cannot_assign_cancelled_delivery(
    client,
    admin,
    rider,
    customer,
    booked,
):
    delivery, _ = booked
    delivery_id = delivery["id"]

    client.post(
        f"{API}/deliveries/{delivery_id}/cancel",
        headers=customer,
    )

    response = assign(
        client,
        admin,
        delivery_id,
        rider["id"],
    )

    assert response.status_code == 409


def test_rider_only_sees_assigned_deliveries(
    client,
    admin,
    rider,
    rider2,
    booked,
):
    delivery, _ = booked
    delivery_id = delivery["id"]

    rider_deliveries = client.get(
        f"{API}/rider/deliveries",
        headers=rider["headers"],
    ).json()

    assert rider_deliveries["total"] == 0

    assign(client, admin, delivery_id, rider["id"])

    rider_deliveries = client.get(
        f"{API}/rider/deliveries",
        headers=rider["headers"],
    ).json()

    assert rider_deliveries["total"] == 1

    assert client.get(
        f"{API}/rider/deliveries/{delivery_id}",
        headers=rider["headers"],
    ).status_code == 200

    rider2_deliveries = client.get(
        f"{API}/rider/deliveries",
        headers=rider2["headers"],
    ).json()

    assert rider2_deliveries["total"] == 0

    assert client.get(
        f"{API}/rider/deliveries/{delivery_id}",
        headers=rider2["headers"],
    ).status_code == 404

    assert client.get(
        f"{API}/deliveries/{delivery_id}",
        headers=rider2["headers"],
    ).status_code == 404

    assert set_status(
        client,
        rider2,
        delivery_id,
        "picked_up",
    ).status_code == 404


def test_wrong_code_does_not_change_status(
    client,
    in_transit,
    rider,
    customer,
):
    delivery, code = in_transit
    delivery_id = delivery["id"]

    wrong_code = f"{(int(code) + 1) % 10000:04d}"

    response = client.post(
        f"{API}/rider/deliveries/{delivery_id}/verify-code",
        headers=rider["headers"],
        json={"code": wrong_code},
    )

    assert response.status_code == 400

    delivery_response = client.get(
        f"{API}/deliveries/{delivery_id}",
        headers=customer,
    )

    assert delivery_response.json()["status"] == "in_transit"

    tracking = client.get(
        f"{API}/deliveries/{delivery_id}/tracking",
        headers=customer,
    ).json()

    assert tracking["events"][-1]["new_status"] == "in_transit"


def test_code_format_validated(client, in_transit, rider):
    delivery, _ = in_transit

    for bad_code in ("123", "12345", "abcd", ""):
        response = client.post(
            f"{API}/rider/deliveries/{delivery['id']}/verify-code",
            headers=rider["headers"],
            json={"code": bad_code},
        )

        assert response.status_code == 422


def test_code_only_works_when_in_transit(
    client,
    admin,
    rider,
    booked,
):
    delivery, code = booked
    delivery_id = delivery["id"]

    assign(client, admin, delivery_id, rider["id"])

    response = client.post(
        f"{API}/rider/deliveries/{delivery_id}/verify-code",
        headers=rider["headers"],
        json={"code": code},
    )

    assert response.status_code == 409


def test_other_rider_cannot_verify_code(
    client,
    in_transit,
    rider2,
):
    delivery, code = in_transit

    response = client.post(
        f"{API}/rider/deliveries/{delivery['id']}/verify-code",
        headers=rider2["headers"],
        json={"code": code},
    )

    assert response.status_code == 404


def test_customer_and_admin_cannot_verify_code(
    client,
    in_transit,
    customer,
    admin,
):
    delivery, code = in_transit

    for headers in (customer, admin):
        response = client.post(
            f"{API}/rider/deliveries/{delivery['id']}/verify-code",
            headers=headers,
            json={"code": code},
        )

        assert response.status_code == 403


def test_admin_rider_management(client, admin):
    response = client.post(
        f"{API}/admin/riders",
        headers=admin,
        json={
            "email": "r9@x.com",
            "password": "Password123!",
            "full_name": "R9",
            "phone": "0803",
        },
    )

    assert response.status_code == 201
    assert response.json()["role"] == "rider"

    rider_id = response.json()["id"]

    duplicate = client.post(
        f"{API}/admin/riders",
        headers=admin,
        json={
            "email": "r9@x.com",
            "password": "Password123!",
            "full_name": "R9",
        },
    )

    assert duplicate.status_code == 409

    response = client.patch(
        f"{API}/admin/riders/{rider_id}",
        headers=admin,
        json={
            "full_name": "Renamed",
            "phone": "0900",
        },
    )

    assert response.json()["full_name"] == "Renamed"

    assert client.patch(
        f"{API}/admin/riders/{rider_id}",
        headers=admin,
        json={"role": "admin"},
    ).status_code == 422

    assert client.patch(
        f"{API}/admin/riders/9999",
        headers=admin,
        json={"is_active": False},
    ).status_code == 404

    riders = client.get(
        f"{API}/admin/riders",
        headers=admin,
    ).json()

    assert riders["total"] == 1

    inactive_riders = client.get(
        f"{API}/admin/riders?is_active=false",
        headers=admin,
    ).json()

    assert inactive_riders["total"] == 0


def test_admin_lists_and_stats(
    client,
    admin,
    rider,
    customer,
    customer2,
    booked,
):
    delivery, _ = booked

    from tests.conftest import BOOKING

    client.post(
        f"{API}/deliveries",
        headers=customer2,
        json=BOOKING,
    )

    assign(
        client,
        admin,
        delivery["id"],
        rider["id"],
    )

    all_deliveries = client.get(
        f"{API}/admin/deliveries",
        headers=admin,
    ).json()

    assert all_deliveries["total"] == 2

    assigned_deliveries = client.get(
        f"{API}/admin/deliveries?status=assigned",
        headers=admin,
    ).json()

    assert assigned_deliveries["total"] == 1

    rider_deliveries = client.get(
        f"{API}/admin/deliveries?rider_id={rider['id']}",
        headers=admin,
    ).json()

    assert rider_deliveries["total"] == 1

    tracking_ref = delivery["tracking_ref"]

    matching_deliveries = client.get(
        f"{API}/admin/deliveries?tracking_ref={tracking_ref}",
        headers=admin,
    ).json()

    assert matching_deliveries["total"] == 1

    customers = client.get(
        f"{API}/admin/customers",
        headers=admin,
    ).json()

    assert customers["total"] == 2

    stats = client.get(
        f"{API}/admin/stats",
        headers=admin,
    ).json()

    assert stats["total_deliveries"] == 2
    assert stats["by_status"]["assigned"] == 1
    assert stats["by_status"]["pending"] == 1
    assert stats["total_riders"] == 1
    assert stats["active_riders"] == 1
    assert stats["total_customers"] == 2
    assert stats["revenue_delivered_ngn"] == 0