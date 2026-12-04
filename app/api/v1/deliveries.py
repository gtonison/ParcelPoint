from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_customer
from app.db.session import get_db
from app.models import DeliveryStatus, User
from app.schemas.delivery import (
    CancelRequest,
    DeliveryBooked,
    DeliveryCreate,
    DeliveryOut,
    Page,
    QuoteRequest,
    QuoteResponse,
    TrackingOut,
)
from app.services import delivery_service as svc
from app.services import pricing

router = APIRouter(prefix="/deliveries", tags=["Deliveries"])


@router.post("/quote", response_model=QuoteResponse)
def quote(data: QuoteRequest, user: User = Depends(require_customer)):
    return pricing.quote(**data.model_dump())


@router.post("", response_model=DeliveryBooked, status_code=201)
def book(
    data: DeliveryCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_customer),
):
    
    delivery, code = svc.book_delivery(db, user, data)
    details = DeliveryOut.model_validate(delivery).model_dump()
    return DeliveryBooked(**details, delivery_code=code)


@router.get("", response_model=Page[DeliveryOut])
def list_my_deliveries(
    status: DeliveryStatus | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(require_customer),
):
    items, total = svc.list_deliveries(
        db,
        customer_id=user.id,
        status=status,
        page=page,
        page_size=page_size,
    )
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.get("/{delivery_id}", response_model=DeliveryOut)
def get_delivery(
    delivery_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return svc.get_delivery_for_user(db, delivery_id, user)


@router.get("/{delivery_id}/tracking", response_model=TrackingOut)
def tracking(
    delivery_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    delivery = svc.get_delivery_for_user(db, delivery_id, user)
    return TrackingOut(
        tracking_ref=delivery.tracking_ref,
        status=delivery.status,
        events=delivery.events,
    )
    

@router.post("/{delivery_id}/cancel", response_model=DeliveryOut)
def cancel(
    delivery_id: int,
    data: CancelRequest | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_customer),
):
    delivery = svc.get_delivery_for_user(db, delivery_id, user)
    note = data.note if data else None
    return svc.cancel_delivery(db, delivery, user, note)