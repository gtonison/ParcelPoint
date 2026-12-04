from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


revision: str = "0001"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("phone", sa.String(length=30), nullable=True),
        sa.Column("hashed_password", sa.String(length=255), nullable=False),
        sa.Column(
            "role",
            sa.Enum(
                "customer",
                "rider",
                "admin",
                name="userrole",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )

    with op.batch_alter_table("users") as batch_op:
        batch_op.create_index(
            batch_op.f("ix_users_email"),
            ["email"],
            unique=True,
        )
        batch_op.create_index(
            batch_op.f("ix_users_role"),
            ["role"],
            unique=False,
        )

    op.create_table(
        "deliveries",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("tracking_ref", sa.String(length=20), nullable=False),
        sa.Column("customer_id", sa.Integer(), nullable=False),
        sa.Column("rider_id", sa.Integer(), nullable=True),
        sa.Column("pickup_address", sa.String(length=255), nullable=False),
        sa.Column("pickup_lat", sa.Float(), nullable=False),
        sa.Column("pickup_lng", sa.Float(), nullable=False),
        sa.Column("dropoff_address", sa.String(length=255), nullable=False),
        sa.Column("dropoff_lat", sa.Float(), nullable=False),
        sa.Column("dropoff_lng", sa.Float(), nullable=False),
        sa.Column("sender_name", sa.String(length=120), nullable=False),
        sa.Column("sender_phone", sa.String(length=30), nullable=False),
        sa.Column("recipient_name", sa.String(length=120), nullable=False),
        sa.Column("recipient_phone", sa.String(length=30), nullable=False),
        sa.Column("parcel_description", sa.Text(), nullable=False),
        sa.Column("distance_km", sa.Float(), nullable=False),
        sa.Column(
            "price_ngn",
            sa.Numeric(
                precision=12,
                scale=2,
                asdecimal=False,
            ),
            nullable=False,
        ),
        sa.Column(
            "status",
            sa.Enum(
                "pending",
                "assigned",
                "picked_up",
                "in_transit",
                "delivered",
                "cancelled",
                "failed",
                name="deliverystatus",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("delivery_code_hash", sa.String(length=255), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "pickup_lat BETWEEN -90 AND 90 "
            "AND dropoff_lat BETWEEN -90 AND 90",
            name="ck_lat",
        ),
        sa.CheckConstraint(
            "pickup_lng BETWEEN -180 AND 180 "
            "AND dropoff_lng BETWEEN -180 AND 180",
            name="ck_lng",
        ),
        sa.ForeignKeyConstraint(["customer_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["rider_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    with op.batch_alter_table("deliveries") as batch_op:
        batch_op.create_index(
            batch_op.f("ix_deliveries_customer_id"),
            ["customer_id"],
            unique=False,
        )
        batch_op.create_index(
            batch_op.f("ix_deliveries_rider_id"),
            ["rider_id"],
            unique=False,
        )
        batch_op.create_index(
            batch_op.f("ix_deliveries_status"),
            ["status"],
            unique=False,
        )
        batch_op.create_index(
            batch_op.f("ix_deliveries_tracking_ref"),
            ["tracking_ref"],
            unique=True,
        )

    op.create_table(
        "delivery_tracking_events",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("delivery_id", sa.Integer(), nullable=False),
        sa.Column(
            "previous_status",
            sa.Enum(
                "pending",
                "assigned",
                "picked_up",
                "in_transit",
                "delivered",
                "cancelled",
                "failed",
                name="deliverystatus",
                native_enum=False,
            ),
            nullable=True,
        ),
        sa.Column(
            "new_status",
            sa.Enum(
                "pending",
                "assigned",
                "picked_up",
                "in_transit",
                "delivered",
                "cancelled",
                "failed",
                name="deliverystatus",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("changed_by_id", sa.Integer(), nullable=False),
        sa.Column("note", sa.String(length=500), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["changed_by_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["delivery_id"], ["deliveries.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    with op.batch_alter_table("delivery_tracking_events") as batch_op:
        batch_op.create_index(
            batch_op.f("ix_delivery_tracking_events_delivery_id"),
            ["delivery_id"],
            unique=False,
        )


def downgrade() -> None:
    with op.batch_alter_table("delivery_tracking_events") as batch_op:
        batch_op.drop_index(
            batch_op.f("ix_delivery_tracking_events_delivery_id")
        )

    op.drop_table("delivery_tracking_events")

    with op.batch_alter_table("deliveries") as batch_op:
        batch_op.drop_index(
            batch_op.f("ix_deliveries_tracking_ref")
        )
        batch_op.drop_index(
            batch_op.f("ix_deliveries_status")
        )
        batch_op.drop_index(
            batch_op.f("ix_deliveries_rider_id")
        )
        batch_op.drop_index(
            batch_op.f("ix_deliveries_customer_id")
        )

    op.drop_table("deliveries")

    with op.batch_alter_table("users") as batch_op:
        batch_op.drop_index(
            batch_op.f("ix_users_role")
        )
        batch_op.drop_index(
            batch_op.f("ix_users_email")
        )

    op.drop_table("users")
