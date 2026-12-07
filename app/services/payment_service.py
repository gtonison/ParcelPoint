import secrets
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    Delivery,
    DeliveryStatus,
    Payment,
    PaymentStatus,
    User,
)
from app.services import paystack_service
from app.services.errors import AppError


def _amount_to_kobo(amount_ngn: float) -> int:
    amount = Decimal(str(amount_ngn)) * 100
    return int(amount.quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def initialize_payment(
    db: Session,
    delivery_id: int,
    customer: User,
) -> dict:
    delivery = db.scalar(
        select(Delivery).where(
            Delivery.id == delivery_id,
            Delivery.customer_id == customer.id,
        )
    )

    if not delivery:
        raise AppError(404, "Delivery not found")

    if delivery.status != DeliveryStatus.pending:
        raise AppError(409, "Payment is only available for pending deliveries")

    successful_payment = db.scalar(
        select(Payment).where(
            Payment.delivery_id == delivery.id,
            Payment.status == PaymentStatus.successful,
        )
    )

    if successful_payment:
        raise AppError(409, "This delivery has already been paid for")

    if not customer.email:
        raise AppError(400, "Customer email is required for payment")

    amount_kobo = _amount_to_kobo(delivery.price_ngn)

    if amount_kobo <= 0:
        raise AppError(400, "Invalid delivery payment amount")

    reference = f"PP-{delivery.id}-{secrets.token_hex(8)}"

    payment = Payment(
        delivery_id=delivery.id,
        customer_id=customer.id,
        reference=reference,
        amount_kobo=amount_kobo,
        currency="NGN",
        status=PaymentStatus.pending,
        gateway="paystack",
    )

    db.add(payment)
    db.commit()
    db.refresh(payment)

    transaction = paystack_service.initialize_transaction(
        email=customer.email,
        amount_kobo=amount_kobo,
        reference=reference,
        metadata={
            "payment_id": payment.id,
            "delivery_id": delivery.id,
            "customer_id": customer.id,
        },
    )

    if transaction.get("reference") != reference:
        raise AppError(502, "Paystack returned an unexpected reference")

    return {
        "authorization_url": transaction["authorization_url"],
        "access_code": transaction["access_code"],
        "reference": reference,
        "amount_kobo": amount_kobo,
        "currency": "NGN",
    }


def verify_payment(
    db: Session,
    reference: str,
    customer: User,
) -> Payment:
    payment = db.scalar(
        select(Payment).where(
            Payment.reference == reference,
            Payment.customer_id == customer.id,
        )
    )

    if not payment:
        raise AppError(404, "Payment not found")

    if payment.status == PaymentStatus.successful:
        return payment

    transaction = paystack_service.verify_transaction(reference)

    if transaction.get("reference") != payment.reference:
        raise AppError(400, "Payment reference does not match")

    if transaction.get("amount") != payment.amount_kobo:
        raise AppError(400, "Payment amount does not match")

    if transaction.get("currency") != payment.currency:
        raise AppError(400, "Payment currency does not match")

    transaction_status = transaction.get("status")

    if transaction_status == "abandoned":
        payment.status = PaymentStatus.abandoned
        payment.failure_reason = "Payment was abandoned"

    elif transaction_status == "failed":
        payment.status = PaymentStatus.failed
        payment.failure_reason = (
            transaction.get("gateway_response")
            or "Payment failed"
        )

    elif transaction_status != "success":
        return payment

    else:
        delivery = db.get(Delivery, payment.delivery_id)

        if not delivery:
            raise AppError(404, "Associated delivery not found")

        existing_success = db.scalar(
            select(Payment).where(
                Payment.delivery_id == payment.delivery_id,
                Payment.status == PaymentStatus.successful,
                Payment.id != payment.id,
            )
        )

        if existing_success:
            raise AppError(
                409,
                "Another payment has already succeeded for this delivery",
            )

        transaction_id = transaction.get("id")

        if transaction_id is None:
            raise AppError(502, "Paystack transaction ID is missing")

        payment.status = PaymentStatus.successful
        payment.gateway_transaction_id = str(transaction_id)
        payment.paid_at = datetime.now(timezone.utc)
        payment.failure_reason = None

    db.commit()
    db.refresh(payment)

    return payment


def get_payment_history(
    db: Session,
    customer: User,
    page: int = 1,
    page_size: int = 20,
):
    query = select(Payment).where(
        Payment.customer_id == customer.id
    )

    total = db.scalar(
        select(func.count()).select_from(query.subquery())
    ) or 0

    payments = db.scalars(
        query.order_by(Payment.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return payments, total