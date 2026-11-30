from datetime import datetime
from typing import Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import DeliveryStatus

T = TypeVar("T")

Lat = Field(ge=-90, le=90)
Lng = Field(ge=-180, le=180)


class QuoteRequest(BaseModel):
    pickup_lat: float = Lat
    pickup_lng: float = Lng
    dropoff_lat: float = Lat
    dropoff_lng: float = Lng


class QuoteResponse(BaseModel):
    distance_km: float
    base_fee: float
    price_per_km: float
    price_ngn: float
    currency: str = "NGN"


class DeliveryCreate(QuoteRequest):
    pickup_address: str = Field(min_length=3, max_length=255)
    dropoff_address: str = Field(min_length=3, max_length=255)
    sender_name: str = Field(min_length=1, max_length=120)
    sender_phone: str = Field(min_length=5, max_length=30)
    recipient_name: str = Field(min_length=1, max_length=120)
    recipient_phone: str = Field(min_length=5, max_length=30)
    parcel_description: str = Field(min_length=1, max_length=1000)


class DeliveryOut(BaseModel):
    """Standard delivery view. Never includes the delivery code or its hash."""

    model_config = ConfigDict(from_attributes=True)
    id: int
    tracking_ref: str
    customer_id: int
    rider_id: int | None
    pickup_address: str
    pickup_lat: float
    pickup_lng: float
    dropoff_address: str
    dropoff_lat: float
    dropoff_lng: float
    sender_name: str
    sender_phone: str
    recipient_name: str
    recipient_phone: str
    parcel_description: str
    distance_km: float
    price_ngn: float
    status: DeliveryStatus
    created_at: datetime
    updated_at: datetime


class DeliveryBooked(DeliveryOut):
    """Returned once, at booking time, so the customer can share the code."""

    delivery_code: str


class TrackingEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    previous_status: DeliveryStatus | None
    new_status: DeliveryStatus
    changed_by_id: int
    note: str | None
    created_at: datetime


class TrackingOut(BaseModel):
    tracking_ref: str
    status: DeliveryStatus
    events: list[TrackingEventOut]


class RiderStatusUpdate(BaseModel):

    status: Literal["picked_up", "in_transit", "failed"]
    note: str | None = Field(default=None, max_length=500)

    @field_validator("note")
    @classmethod
    def strip_note(cls, v):
        return v.strip() if v else v


class VerifyCodeRequest(BaseModel):
    code: str = Field(pattern=r"^\d{4}$")


class CancelRequest(BaseModel):
    note: str | None = Field(default=None, max_length=500)


class AssignRequest(BaseModel):
    rider_id: int


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int


class StatsOut(BaseModel):
    total_deliveries: int
    by_status: dict[str, int]
    total_customers: int
    total_riders: int
    active_riders: int
    revenue_delivered_ngn: float
    average_distance_km: float