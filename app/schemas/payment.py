from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import PaymentStatus


class PaymentInitializeRequest(BaseModel):
    delivery_id: int = Field(gt=0)


class PaymentInitializeResponse(BaseModel):
    authorization_url: str
    access_code: str
    reference: str
    amount_kobo: int
    currency: str = "NGN"


class PaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    delivery_id: int
    customer_id: int
    reference: str
    amount_kobo: int = Field(gt=0)
    currency: str
    status: PaymentStatus
    gateway: str
    gateway_transaction_id: str | None = None
    failure_reason: str | None = None
    paid_at: datetime | None = None
    refunded_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class PaymentVerificationResponse(BaseModel):
    message: str
    payment: PaymentOut


class PaymentList(BaseModel):
    items: list[PaymentOut]
    total: int