from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env",case_sensitive=True,env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "ParcelPoint"
    VERSION: str = "1.0.0."
    DESCRIPTION: str = "a delivery system "
    DEBUG:bool = False
    DATABASE_URL: str = "sqlite:///./parcelpoint.db"
    
    
    SECRET_KEY: str =Field(min_length=32)
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    BASE_FEE: float = 500.0
    PRICE_PER_KM: float = 150.0
    BCRYPT_ROUNDS: int = 12

    API_PREFIX: str = "/api/v1"

settings = Settings()
