import pytest

from tests.conftest import API


def assign(client, admin, did, rid):
    return client.post(f"{API}/admin/deliveries/{did}/assign", headers=admin, json={"rider_id": rid})


def set_status(client, rider, did, status, note=None):
    body = {"status": status, **({"note": note} if note else {})}
    return client.patch(f"{API}/rider/deliveries/{did}/status", headers=rider["headers"], json=body)


def test_admin_assigns_rider(client, admin, rider, booked):
    d, _ = booked
    r = assign(client, admin, d["id"], rider["id"])
    assert r.status_code == 200 and r.json()["status"] == "assigned" and r.json()["rider_id"] == rider["id"]


def test_assign_errors(client, admin, rider, customer, booked):
    d, _ = booked
    assert assign(client, admin, d["id"], 9999).status_code == 404
    assert assign(client, admin, d["id"], 1).status_code == 404  # id 1 is the admin/customer, not a rider
    assert assign(client, admin, 9999, rider["id"]).status_code == 404
    assert assign(client, customer, d["id"], rider["id"]).status_code == 403
    assert assign(client, admin, d["id"], rider["id"]).status_code == 200
    assert assign(client, admin, d["id"], rider["id"]).status_code == 409  # already assigned


def test_cannot_assign_inactive_rider(client, admin, rider, booked):
    d, _ = booked
    client.patch(f"{API}/admin/riders/{rider['id']}", headers=admin, json={"is_active": False})
    assert assign(client, admin, d["id"], rider["id"]).status_code == 409

def test_full_happy_path_and_tracking_history(client, admin, rider, customer, booked):
    d, code = booked
    assign(client, admin, d["id"], rider["id"])
    assert set_status(client, rider, d["id"], "picked_up").status_code == 200
    assert set_status(client, rider, d["id"], "in_transit").status_code == 200
    r = client.post(f"{API}/rider/deliveries/{d['id']}/verify-code", headers=rider["headers"], json={"code": code})
    assert r.status_code == 200 and r.json()["status"] == "delivered"

    t = client.get(f"{API}/deliveries/{d['id']}/tracking", headers=customer).json()
    assert t["status"] == "delivered"
    path = [(e["previous_status"], e["new_status"]) for e in t["events"]]
    assert path == [(None, "pending"), ("pending", "assigned"), ("assigned", "picked_up"),
                    ("picked_up", "in_transit"), ("in_transit", "delivered")]
    assert all(e["changed_by_id"] and e["created_at"] for e in t["events"])
    assert t["events"][1]["changed_by_id"] != t["events"][2]["changed_by_id"]  # admin vs rider


def test_cannot_pick_up_before_assignment(client, rider, booked):
    d, _ = booked
    assert set_status(client, rider, d["id"], "picked_up").status_code == 404


def test_cannot_skip_steps(client, admin, rider, booked):
    d, _ = booked
    assign(client, admin, d["id"], rider["id"])
    assert set_status(client, rider, d["id"], "in_transit").status_code == 409  
    assert set_status(client, rider, d["id"], "failed", "x").status_code == 409 
    set_status(client, rider, d["id"], "picked_up")
    assert set_status(client, rider, d["id"], "picked_up").status_code == 409  


def test_riders_cannot_set_delivered_or_arbitrary_status(client, admin, rider, booked):
    d, _ = booked
    assign(client, admin, d["id"], rider["id"])
    for s in ("delivered", "cancelled", "pending", "assigned", "nonsense"):
        assert set_status(client, rider, d["id"], s).status_code == 422


def test_failed_requires_reason_and_is_terminal(client, in_transit, rider):
    d, code = in_transit
    assert set_status(client, rider, d["id"], "failed").status_code == 422
    r = set_status(client, rider, d["id"], "failed", "Recipient unreachable")
    assert r.status_code == 200 and r.json()["status"] == "failed"
    assert set_status(client, rider, d["id"], "in_transit").status_code == 409
    r = client.post(f"{API}/rider/deliveries/{d['id']}/verify-code", headers=rider["headers"], json={"code": code})
    assert r.status_code == 409


def test_failure_reason_recorded_in_tracking(client, in_transit, rider, customer):
    d, _ = in_transit
    set_status(client, rider, d["id"], "failed", "Wrong address")
    ev = client.get(f"{API}/deliveries/{d['id']}/tracking", headers=customer).json()["events"][-1]
    assert ev["new_status"] == "failed" and ev["note"] == "Wrong address"


# ---- cancellation ----
@pytest.mark.parametrize("assigned_first", [False, True])
def test_customer_can_cancel_pending_or_assigned(client, admin, rider, customer, booked, assigned_first):
    d, _ = booked
    if assigned_first:
        assign(client, admin, d["id"], rider["id"])
    r = client.post(f"{API}/deliveries/{d['id']}/cancel", headers=customer)
    assert r.status_code == 200 and r.json()["status"] == "cancelled"
    assert client.post(f"{API}/deliveries/{d['id']}/cancel", headers=customer).status_code == 409  


@pytest.mark.parametrize("status", ["picked_up", "in_transit"])
def test_customer_cannot_cancel_after_pickup(client, admin, rider, customer, booked, status):
    d, _ = booked
    assign(client, admin, d["id"], rider["id"])
    set_status(client, rider, d["id"], "picked_up")
    if status == "in_transit":
        set_status(client, rider, d["id"], "in_transit")
    assert client.post(f"{API}/deliveries/{d['id']}/cancel", headers=customer).status_code == 409


def test_cannot_cancel_delivered(client, in_transit, rider, customer):
    d, code = in_transit
    client.post(f"{API}/rider/deliveries/{d['id']}/verify-code", headers=rider["headers"], json={"code": code})
    assert client.post(f"{API}/deliveries/{d['id']}/cancel", headers=customer).status_code == 409


def test_cannot_assign_cancelled_delivery(client, admin, rider, customer, booked):
    d, _ = booked
    client.post(f"{API}/deliveries/{d['id']}/cancel", headers=customer)
    assert assign(client, admin, d["id"], rider["id"]).status_code == 409


# ---- rider access ----
def test_rider_only_sees_assigned_deliveries(client, admin, rider, rider2, booked):
    d, _ = booked
    assert client.get(f"{API}/rider/deliveries", headers=rider["headers"]).json()["total"] == 0
    assign(client, admin, d["id"], rider["id"])
    assert client.get(f"{API}/rider/deliveries", headers=rider["headers"]).json()["total"] == 1
    assert client.get(f"{API}/rider/deliveries/{d['id']}", headers=rider["headers"]).status_code == 200
    assert client.get(f"{API}/rider/deliveries", headers=rider2["headers"]).json()["total"] == 0
    assert client.get(f"{API}/rider/deliveries/{d['id']}", headers=rider2["headers"]).status_code == 404
    assert client.get(f"{API}/deliveries/{d['id']}", headers=rider2["headers"]).status_code == 404
    assert set_status(client, rider2, d["id"], "picked_up").status_code == 404


# ---- delivery code ----
def test_wrong_code_does_not_change_status(client, in_transit, rider, customer):
    d, code = in_transit
    wrong = f"{(int(code) + 1) % 10000:04d}"
    r = client.post(f"{API}/rider/deliveries/{d['id']}/verify-code", headers=rider["headers"], json={"code": wrong})
    assert r.status_code == 400
    assert client.get(f"{API}/deliveries/{d['id']}", headers=customer).json()["status"] == "in_transit"
    events = client.get(f"{API}/deliveries/{d['id']}/tracking", headers=customer).json()["events"]
    assert events[-1]["new_status"] == "in_transit" 


def test_code_format_validated(client, in_transit, rider):
    d, _ = in_transit
    for bad in ("123", "12345", "abcd", ""):
        r = client.post(f"{API}/rider/deliveries/{d['id']}/verify-code", headers=rider["headers"], json={"code": bad})
        assert r.status_code == 422


def test_code_only_works_when_in_transit(client, admin, rider, booked):
    d, code = booked
    assign(client, admin, d["id"], rider["id"])
    r = client.post(f"{API}/rider/deliveries/{d['id']}/verify-code", headers=rider["headers"], json={"code": code})
    assert r.status_code == 409


def test_other_rider_cannot_verify_code(client, in_transit, rider2):
    d, code = in_transit
    r = client.post(f"{API}/rider/deliveries/{d['id']}/verify-code", headers=rider2["headers"], json={"code": code})
    assert r.status_code == 404


def test_customer_and_admin_cannot_verify_code(client, in_transit, customer, admin):
    d, code = in_transit
    for h in (customer, admin):
        r = client.post(f"{API}/rider/deliveries/{d['id']}/verify-code", headers=h, json={"code": code})
        assert r.status_code == 403

def test_admin_rider_management(client, admin):
    r = client.post(f"{API}/admin/riders", headers=admin,
                    json={"email": "r9@x.com", "password": "Password123!", "full_name": "R9", "phone": "0803"})
    assert r.status_code == 201 and r.json()["role"] == "rider"
    rid = r.json()["id"]
    assert client.post(f"{API}/admin/riders", headers=admin,
                       json={"email": "r9@x.com", "password": "Password123!", "full_name": "R9"}).status_code == 409
    r = client.patch(f"{API}/admin/riders/{rid}", headers=admin, json={"full_name": "Renamed", "phone": "0900"})
    assert r.json()["full_name"] == "Renamed"
    assert client.patch(f"{API}/admin/riders/{rid}", headers=admin, json={"role": "admin"}).status_code == 422
    assert client.patch(f"{API}/admin/riders/9999", headers=admin, json={"is_active": False}).status_code == 404
    lst = client.get(f"{API}/admin/riders", headers=admin).json()
    assert lst["total"] == 1
    assert client.get(f"{API}/admin/riders?is_active=false", headers=admin).json()["total"] == 0


def test_admin_lists_and_stats(client, admin, rider, customer, customer2, booked):
    d, code = booked
    client.post(f"{API}/deliveries", headers=customer2, json=__import__("tests.conftest", fromlist=["BOOKING"]).BOOKING)
    assign(client, admin, d["id"], rider["id"])
    assert client.get(f"{API}/admin/deliveries", headers=admin).json()["total"] == 2
    assert client.get(f"{API}/admin/deliveries?status=assigned", headers=admin).json()["total"] == 1
    assert client.get(f"{API}/admin/deliveries?rider_id={rider['id']}", headers=admin).json()["total"] == 1
    ref = d["tracking_ref"]
    assert client.get(f"{API}/admin/deliveries?tracking_ref={ref}", headers=admin).json()["total"] == 1
    assert client.get(f"{API}/admin/customers", headers=admin).json()["total"] == 2
    s = client.get(f"{API}/admin/stats", headers=admin).json()
    assert s["total_deliveries"] == 2 and s["by_status"]["assigned"] == 1 and s["by_status"]["pending"] == 1
    assert s["total_riders"] == 1 and s["active_riders"] == 1 and s["total_customers"] == 2
    assert s["revenue_delivered_ngn"] == 0
