"""User Pydantic schemas for request/response validation."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class AddressBase(BaseModel):
    """Base address schema."""

    street: Optional[str] = None
    city: Optional[str] = None
    province: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None


class AddressCreate(AddressBase):
    """Address creation schema."""

    pass


class AddressUpdate(AddressBase):
    """Address update schema."""

    pass


class AddressResponse(AddressBase):
    """Address response schema."""

    pass


class UserBase(BaseModel):
    """Base user schema."""

    email: EmailStr
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    avatar: Optional[str] = None
    role: str = "user"
    preferred_language: str = "en"


class UserCreate(UserBase):
    """User creation schema."""

    password: str = Field(min_length=8)


class UserUpdate(BaseModel):
    """User update schema."""

    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    avatar: Optional[str] = None
    preferred_language: Optional[str] = None
    address: Optional[AddressUpdate] = None


class UserResponse(UserBase):
    """User response schema."""

    id: str
    is_verified: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class UserOverview(BaseModel):
    """User overview/stats schema."""

    id: str
    email: EmailStr
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    favorites_count: int = 0
    adoption_requests_count: int = 0

    model_config = {"from_attributes": True}
