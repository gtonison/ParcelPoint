from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import require_customer
from app.db.session import get_db
from app.models import User
from app.schemas.payment import (
    PaymentInitializeRequest,
    PaymentInitializeResponse,
    PaymentList,
    PaymentOut,
    PaymentVerificationResponse,
)
from app.services import payment_service as svc


router = APIRouter(
    prefix="/payments",
    tags=["Payments"],
)


@router.post(
    "/initialize",
    response_model=PaymentInitializeResponse,
)
def initialize_payment(
    data: PaymentInitializeRequest,
    db: Session = Depends(get_db),
    customer: User = Depends(require_customer),
):
    return svc.initialize_payment(
        db=db,
        delivery_id=data.delivery_id,
        customer=customer,
    )


@router.post(
    "/verify",
    response_model=PaymentVerificationResponse,
)
def verify_payment(
    reference: str = Query(min_length=1, max_length=100),
    db: Session = Depends(get_db),
    customer: User = Depends(require_customer),
):
    payment = svc.verify_payment(
        db=db,
        reference=reference,
        customer=customer,
    )

    return PaymentVerificationResponse(
        message=(
            "Payment successful"
            if payment.status.value == "successful"
            else "Payment was not successful"
        ),
        payment=PaymentOut.model_validate(payment),
    )


@router.get(
    "",
    response_model=PaymentList,
)
def payment_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    customer: User = Depends(require_customer),
):
    payments, total = svc.get_payment_history(
        db=db,
        customer=customer,
        page=page,
        page_size=page_size,
    )

    return PaymentList(
        items=payments,
        total=total,
    )