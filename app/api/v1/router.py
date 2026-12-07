from fastapi import APIRouter

from app.api.v1 import admin, auth, deliveries, payments, rider


api_router = APIRouter()

api_router.include_router(auth.router)
api_router.include_router(deliveries.router)
api_router.include_router(payments.router)
api_router.include_router(rider.router)
api_router.include_router(admin.router)