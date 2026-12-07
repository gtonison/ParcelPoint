from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=True,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "ParcelPoint"
    VERSION: str = "1.0.0"
    DESCRIPTION: str = "A parcel delivery system"
    DEBUG: bool = False

    DATABASE_URL: str = "sqlite:///./parcelpoint.db"

    SECRET_KEY: str = Field(min_length=32)
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    BCRYPT_ROUNDS: int = 12

    BASE_FEE: float = 500.0
    PRICE_PER_KM: float = 150.0

    API_PREFIX: str = "/api/v1"

    RESEND_API_KEY: str | None = None
    MAIL_FROM: str = "ParcelPoint <onboarding@resend.dev>"

    BACKEND_PUBLIC_URL: str = "http://127.0.0.1:8000"
    EMAIL_VERIFICATION_EXPIRE_MINUTES: int = 30

    PAYSTACK_SECRET_KEY: str | None = None
    PAYSTACK_PUBLIC_KEY: str | None = None
    PAYSTACK_CALLBACK_URL: str | None = None

    PAYSTACK_TIMEOUT_SECONDS: int = 30


settings = Settings()