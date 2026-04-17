"""User model for MongoDB."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class AddressModel(BaseModel):
    """User address model."""

    street: Optional[str] = None
    city: Optional[str] = None
    province: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None


class UserModel(BaseModel):
    """User database model."""

    id: Optional[str] = Field(default=None, alias="_id")
    email: EmailStr
    password_hash: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    avatar: Optional[str] = None
    role: str = "user"  # user, admin
    is_verified: bool = False
    verification_token: Optional[str] = None
    verification_expires: Optional[datetime] = None
    preferred_language: str = "en"
    address: Optional[AddressModel] = None
    favorites: list[str] = []  # List of animal IDs
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {
        "populate_by_name": True,
        "arbitrary_types_allowed": True,
    }
