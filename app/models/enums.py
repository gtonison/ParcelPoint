from enum import Enum


class UserRole(str, Enum):
    customer = "customer"
    rider = "rider"
    admin = "admin"


class DeliveryStatus(str, Enum):
    pending = "pending"
    assigned = "assigned"
    picked_up = "picked_up"
    in_transit = "in_transit"
    delivered = "delivered"
    cancelled = "cancelled"
    failed = "failed"


class PaymentStatus(str, Enum):
    pending = "pending"
    successful = "successful"
    failed = "failed"
    abandoned = "abandoned"
    refunded = "refunded"
    partially_refunded = "partially_refunded"