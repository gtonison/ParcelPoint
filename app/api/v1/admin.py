from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.security import hash_secret
from app.db.session import get_db
from app.models import Delivery, DeliveryStatus, User, UserRole
from app.schemas.delivery import AssignRequest, DeliveryOut, Page, StatsOut
from app.schemas.user import RiderCreate, RiderUpdate, UserOut
from app.services import auth_service
from app.services import delivery_service as svc
from app.services.errors import AppError

router = APIRouter(prefix="/admin", tags=["Admin"], dependencies=[Depends(require_admin)])

def paginate_users(db, query, page, page_size):
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    offset = (page - 1) * page_size
    users = db.scalars(query.order_by(User.id).offset(offset).limit(page_size)).all()
    return Page(items=users, total=total, page=page, page_size=page_size)


def count_users(db, *conditions):
    return db.scalar(select(func.count()).select_from(User).where(*conditions))



@router.post("/riders", response_model=UserOut, status_code=201)
def create_rider(data: RiderCreate, db: Session = Depends(get_db)):
    return auth_service.create_user(
        db,
        email=data.email,
        password=data.password,
        full_name=data.full_name,
        phone=data.phone,
        role=UserRole.rider,
    )


@router.get("/riders", response_model=Page[UserOut])
def list_riders(
    is_active: bool | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = select(User).where(User.role == UserRole.rider)
    if is_active is not None:
        query = query.where(User.is_active == is_active)
    return paginate_users(db, query, page, page_size)


@router.patch("/riders/{rider_id}", response_model=UserOut)
def update_rider(rider_id: int, data: RiderUpdate, db: Session = Depends(get_db)):
    rider = db.get(User, rider_id)
    if not rider or rider.role != UserRole.rider:
        raise AppError(404, "Rider not found")

    changes = data.model_dump(exclude_unset=True)
    if "password" in changes:
        rider.hashed_password = hash_secret(changes.pop("password"))
    for field, value in changes.items():
        setattr(rider, field, value)

    db.commit()
    return rider


@router.get("/customers", response_model=Page[UserOut])
def list_customers(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = select(User).where(User.role == UserRole.customer)
    return paginate_users(db, query, page, page_size)


@router.get("/deliveries", response_model=Page[DeliveryOut])
def all_deliveries(
    status: DeliveryStatus | None = None,
    customer_id: int | None = None,
    rider_id: int | None = None,
    tracking_ref: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    items, total = svc.list_deliveries(
        db,
        customer_id=customer_id,
        rider_id=rider_id,
        status=status,
        search=tracking_ref,
        page=page,
        page_size=page_size,
    )
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.post("/deliveries/{delivery_id}/assign", response_model=DeliveryOut)
def assign(
    delivery_id: int,
    data: AssignRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    delivery = db.get(Delivery, delivery_id)
    if not delivery:
        raise AppError(404, "Delivery not found")
    return svc.assign_rider(db, delivery, data.rider_id, admin)



@router.get("/stats", response_model=StatsOut)
def stats(db: Session = Depends(get_db)):
    rows = db.execute(select(Delivery.status, func.count()).group_by(Delivery.status)).all()
    counts = dict(rows)
    by_status = {status.value: counts.get(status, 0) for status in DeliveryStatus}

    revenue = db.scalar(
        select(func.coalesce(func.sum(Delivery.price_ngn), 0))
        .where(Delivery.status == DeliveryStatus.delivered)
    )
    average_distance = db.scalar(select(func.coalesce(func.avg(Delivery.distance_km), 0)))

    is_rider = User.role == UserRole.rider
    return StatsOut(
        total_deliveries=sum(by_status.values()),
        by_status=by_status,
        total_customers=count_users(db, User.role == UserRole.customer),
        total_riders=count_users(db, is_rider),
        active_riders=count_users(db, is_rider, User.is_active.is_(True)),
        revenue_delivered_ngn=round(float(revenue), 2),
        average_distance_km=round(float(average_distance), 3),
    )