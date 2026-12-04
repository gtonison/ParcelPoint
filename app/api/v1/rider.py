from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import require_rider
from app.db.session import get_db
from app.models import DeliveryStatus, User
from app.schemas.delivery import DeliveryOut, Page, RiderStatusUpdate, VerifyCodeRequest
from app.services import delivery_service as svc

router = APIRouter(prefix="/rider", tags=["Rider"])


@router.get("/deliveries", response_model=Page[DeliveryOut])
def my_assigned(
    status: DeliveryStatus | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    rider: User = Depends(require_rider),
):
    items, total = svc.list_deliveries(
        db,
        rider_id=rider.id,
        status=status,
        page=page,
        page_size=page_size,
    )
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.get("/deliveries/{delivery_id}", response_model=DeliveryOut)
def detail(
    delivery_id: int,
    db: Session = Depends(get_db),
    rider: User = Depends(require_rider),
):
    return svc.get_delivery_for_user(db, delivery_id, rider)


@router.patch("/deliveries/{delivery_id}/status", response_model=DeliveryOut)
def update_status(
    delivery_id: int,
    data: RiderStatusUpdate,
    db: Session = Depends(get_db),
    rider: User = Depends(require_rider),
):
    delivery = svc.get_delivery_for_user(db, delivery_id, rider)
    new_status = DeliveryStatus(data.status)
    return svc.rider_update_status(db, delivery, rider, new_status, data.note)


@router.post("/deliveries/{delivery_id}/verify-code", response_model=DeliveryOut)
def verify_code(
    delivery_id: int,
    data: VerifyCodeRequest,
    db: Session = Depends(get_db),
    rider: User = Depends(require_rider),
):
    delivery = svc.get_delivery_for_user(db, delivery_id, rider)
    return svc.verify_code_and_complete(db, delivery, rider, data.code)