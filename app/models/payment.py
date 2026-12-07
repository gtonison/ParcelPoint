from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    Enum,
    ForeignKey,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.enums import PaymentStatus
from app.models.user import utcnow

if TYPE_CHECKING:
    from app.models.delivery import Delivery
    from app.models.user import User


class Payment(Base):
    __tablename__ = "payments"

    __table_args__ = (
        CheckConstraint(
            "amount_kobo > 0",
            name="ck_payment_amount_positive",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    delivery_id: Mapped[int] = mapped_column(
        ForeignKey("deliveries.id"),
        index=True,
    )

    customer_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        index=True,
    )

    reference: Mapped[str] = mapped_column(
        String(100),
        unique=True,
        index=True,
    )

    amount_kobo: Mapped[int] = mapped_column(BigInteger)

    currency: Mapped[str] = mapped_column(
        String(3),
        default="NGN",
    )

    status: Mapped[PaymentStatus] = mapped_column(
        Enum(PaymentStatus, native_enum=False),
        default=PaymentStatus.pending,
        index=True,
    )

    gateway: Mapped[str] = mapped_column(
        String(30),
        default="paystack",
    )

    gateway_transaction_id: Mapped[str | None] = mapped_column(
        String(100),
        unique=True,
        nullable=True,
    )

    failure_reason: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True,
    )

    paid_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    refunded_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utcnow,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utcnow,
        onupdate=utcnow,
    )

    delivery: Mapped["Delivery"] = relationship(back_populates="payments")
    customer: Mapped["User"] = relationship()