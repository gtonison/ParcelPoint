from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.api.v1.router import api_router
from app.core.config import settings
from app.services.errors import AppError


app = FastAPI(
    title=f"{settings.APP_NAME} API",
    description="City-based parcel delivery: bookings, pricing, tracking and dispatch.",
    version="1.0.0",
)


@app.exception_handler(AppError)
async def app_error_handler(
    request: Request,
    exc: AppError,
):
    headers = (
        {"WWW-Authenticate": "Bearer"}
        if exc.status_code == 401
        else None
    )

    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
        headers=headers,
    )


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok"}


app.include_router(
    api_router,
    prefix="/api/v1",
)