import secrets
import string

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_secret, verify_secret
from app.models import (
    Delivery,
    DeliveryStatus,
    DeliveryTrackingEvent,
    Payment,
    PaymentStatus,
    User,
    UserRole,
)
from app.schemas.delivery import DeliveryCreate
from app.services import pricing
from app.services.errors import AppError


S = DeliveryStatus


ALLOWED_TRANSITIONS: dict[DeliveryStatus, set[DeliveryStatus]] = {
    S.pending: {S.assigned, S.cancelled},
    S.assigned: {S.picked_up, S.cancelled},
    S.picked_up: {S.in_transit},
    S.in_transit: {S.delivered, S.failed},
    S.delivered: set(),
    S.cancelled: set(),
    S.failed: set(),
}


def _require_successful_payment(
    db: Session,
    delivery: Delivery,
) -> None:
    payment = db.scalar(
        select(Payment.id).where(
            Payment.delivery_id == delivery.id,
            Payment.status == PaymentStatus.successful,
        )
    )

    if payment is None:
        raise AppError(
            409,
            "Delivery must be paid for before processing",
        )


def _new_tracking_ref(db: Session) -> str:
    alphabet = string.ascii_uppercase + string.digits

    while True:
        ref = "PP-" + "".join(
            secrets.choice(alphabet) for _ in range(8)
        )

        existing = db.scalar(
            select(Delivery.id).where(
                Delivery.tracking_ref == ref
            )
        )

        if not existing:
            return ref


def _record(
    db: Session,
    delivery: Delivery,
    new: DeliveryStatus,
    user: User,
    note: str | None,
):
    old = delivery.status

    if new not in ALLOWED_TRANSITIONS[old]:
        raise AppError(
            409,
            f"Invalid status transition: {old.value} -> {new.value}",
        )

    delivery.status = new

    event = DeliveryTrackingEvent(
        delivery=delivery,
        previous_status=old,
        new_status=new,
        changed_by_id=user.id,
        note=note,
    )

    db.add(event)


def book_delivery(
    db: Session,
    customer: User,
    data: DeliveryCreate,
) -> tuple[Delivery, str]:

    quote = pricing.quote(
        data.pickup_lat,
        data.pickup_lng,
        data.dropoff_lat,
        data.dropoff_lng,
    )

    code = f"{secrets.randbelow(10000):04d}"

    delivery = Delivery(
        tracking_ref=_new_tracking_ref(db),
        customer_id=customer.id,
        **data.model_dump(),
        distance_km=quote["distance_km"],
        price_ngn=quote["price_ngn"],
        status=S.pending,
        delivery_code_hash=hash_secret(code),
    )

    db.add(delivery)

    event = DeliveryTrackingEvent(
        delivery=delivery,
        previous_status=None,
        new_status=S.pending,
        changed_by_id=customer.id,
        note="Delivery booked",
    )

    db.add(event)
    db.commit()

    return delivery, code


def get_delivery_for_user(
    db: Session,
    delivery_id: int,
    user: User,
) -> Delivery:

    delivery = db.get(Delivery, delivery_id)

    allowed = delivery is not None and (
        user.role == UserRole.admin
        or (
            user.role == UserRole.customer
            and delivery.customer_id == user.id
        )
        or (
            user.role == UserRole.rider
            and delivery.rider_id == user.id
        )
    )

    if not allowed:
        raise AppError(404, "Delivery not found")

    return delivery


def list_deliveries(
    db: Session,
    *,
    customer_id=None,
    rider_id=None,
    status=None,
    page=1,
    page_size=20,
    search: str | None = None,
):
    stmt = select(Delivery)

    if customer_id is not None:
        stmt = stmt.where(Delivery.customer_id == customer_id)

    if rider_id is not None:
        stmt = stmt.where(Delivery.rider_id == rider_id)

    if status is not None:
        stmt = stmt.where(Delivery.status == status)

    if search:
        stmt = stmt.where(
            Delivery.tracking_ref == search.upper()
        )

    total = db.scalar(
        select(func.count()).select_from(stmt.subquery())
    )

    items = db.scalars(
        stmt.order_by(
            Delivery.created_at.desc(),
            Delivery.id.desc(),
        )
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return items, total


def cancel_delivery(
    db: Session,
    delivery: Delivery,
    user: User,
    note: str | None,
) -> Delivery:

    _record(
        db,
        delivery,
        S.cancelled,
        user,
        note or "Cancelled by customer",
    )

    db.commit()
    return delivery


def assign_rider(
    db: Session,
    delivery: Delivery,
    rider_id: int,
    admin: User,
) -> Delivery:

    _require_successful_payment(db, delivery)

    rider = db.get(User, rider_id)

    if not rider or rider.role != UserRole.rider:
        raise AppError(404, "Rider not found")

    if not rider.is_active:
        raise AppError(409, "Rider account is deactivated")

    _record(
        db,
        delivery,
        S.assigned,
        admin,
        f"Assigned to rider {rider.id}",
    )

    delivery.rider_id = rider.id

    db.commit()
    return delivery


def rider_update_status(
    db: Session,
    delivery: Delivery,
    rider: User,
    new: DeliveryStatus,
    note: str | None,
) -> Delivery:

    _require_successful_payment(db, delivery)

    if new == S.failed and not note:
        raise AppError(
            422,
            "A reason (note) is required when marking a delivery as failed",
        )

    _record(db, delivery, new, rider, note)

    db.commit()
    return delivery


def verify_code_and_complete(
    db: Session,
    delivery: Delivery,
    rider: User,
    code: str,
) -> Delivery:

    _require_successful_payment(db, delivery)

    if delivery.status != S.in_transit:
        raise AppError(
            409,
            f"Delivery must be in_transit to verify a code "
            f"(current: {delivery.status.value})",
        )

    if not verify_secret(code, delivery.delivery_code_hash):
        raise AppError(400, "Incorrect delivery code")

    _record(
        db,
        delivery,
        S.delivered,
        rider,
        "Delivery code verified",
    )

    db.commit()
    return delivery