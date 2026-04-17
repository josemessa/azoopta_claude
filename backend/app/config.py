"""Application configuration using Pydantic Settings."""

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # App settings
    APP_NAME: str = "Azoopta"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # MongoDB settings
    MONGODB_URI: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "azoopta"

    # Redis settings
    REDIS_URL: str = "redis://localhost:6379/0"

    # JWT settings
    ACCESS_TOKEN_SECRET: str = "change-me-in-production"
    ACCESS_TOKEN_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_SECRET: str = "change-me-in-production"
    REFRESH_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Security settings
    BCRYPT_COST: int = 12
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://localhost:5173"

    # Upload settings
    UPLOAD_DIR: str = "uploads"

    # reCAPTCHA settings
    RECAPTCHA_SECRET_KEY: str = ""
    RECAPTCHA_SITE_VERIFY_URL: str = "https://www.google.com/recaptcha/api/siteverify"

    # Zoho Mail settings
    ZOHO_API_KEY: str = ""
    ZOHO_FROM_EMAIL: str = ""
    ZOHO_FROM_NAME: str = "Azoopta"

    # SMTP settings
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = ""
    SMTP_FROM_NAME: str = "Azoopta"

    # Stripe settings
    STRIPE_SECRET_KEY: str = ""
    STRIPE_PUBLISHABLE_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = ""

    # PayPal settings
    PAYPAL_CLIENT_ID: str = ""
    PAYPAL_CLIENT_SECRET: str = ""
    PAYPAL_MODE: str = "sandbox"

    # Google Maps settings
    GOOGLE_MAPS_API_KEY: str = ""


@lru_cache()
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
