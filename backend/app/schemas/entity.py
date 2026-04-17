"""Entity Pydantic schemas for request/response validation."""

from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, EmailStr, Field


class LocationBase(BaseModel):
    """Base location schema."""

    type: str = "Point"
    coordinates: List[float] = Field(default_factory=lambda: [0.0, 0.0])


class LocationCreate(LocationBase):
    """Location creation schema."""

    pass


class LocationResponse(LocationBase):
    """Location response schema."""

    pass


class AddressBase(BaseModel):
    """Base address schema."""

    street: Optional[str] = None
    number: Optional[str] = None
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


class ManagerBase(BaseModel):
    """Base manager schema."""

    name: Optional[str] = None
    surname: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None


class ManagerCreate(ManagerBase):
    """Manager creation schema."""

    pass


class ManagerUpdate(ManagerBase):
    """Manager update schema."""

    pass


class ManagerResponse(ManagerBase):
    """Manager response schema."""

    pass


class SocialMediaBase(BaseModel):
    """Base social media schema."""

    web: Optional[str] = None
    facebook: Optional[str] = None
    instagram: Optional[str] = None
    twitter: Optional[str] = None


class SocialMediaCreate(SocialMediaBase):
    """Social media creation schema."""

    pass


class SocialMediaUpdate(SocialMediaBase):
    """Social media update schema."""

    pass


class SocialMediaResponse(SocialMediaBase):
    """Social media response schema."""

    pass


class PaymentBase(BaseModel):
    """Base payment schema."""

    paypal_email: Optional[EmailStr] = None
    stripe_account_id: Optional[str] = None


class PaymentCreate(PaymentBase):
    """Payment creation schema."""

    pass


class PaymentUpdate(PaymentBase):
    """Payment update schema."""

    pass


class PaymentResponse(PaymentBase):
    """Payment response schema."""

    pass


class EntityBase(BaseModel):
    """Base entity schema."""

    name: str
    agency_type: str = "association"
    cif: Optional[str] = None
    description: Optional[str] = None
    email: EmailStr
    phone: Optional[str] = None
    logo: Optional[str] = None
    images: List[str] = Field(default_factory=list)


class EntityCreate(EntityBase):
    """Entity creation schema."""

    password: str = Field(min_length=8)
    slug: Optional[str] = None
    location: Optional[LocationCreate] = None
    address: Optional[AddressCreate] = None
    manager: Optional[ManagerCreate] = None
    social_media: Optional[SocialMediaCreate] = None
    payment: Optional[PaymentCreate] = None


class EntityUpdate(BaseModel):
    """Entity update schema."""

    name: Optional[str] = None
    agency_type: Optional[str] = None
    cif: Optional[str] = None
    description: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    logo: Optional[str] = None
    images: Optional[List[str]] = None
    location: Optional[LocationCreate] = None
    address: Optional[AddressUpdate] = None
    manager: Optional[ManagerUpdate] = None
    social_media: Optional[SocialMediaUpdate] = None
    payment: Optional[PaymentUpdate] = None
    is_active: Optional[bool] = None


class EntityResponse(EntityBase):
    """Entity response schema."""

    id: str
    slug: str
    is_verified: bool
    is_active: bool
    location: Optional[LocationResponse] = None
    address: Optional[AddressResponse] = None
    manager: Optional[ManagerResponse] = None
    social_media: Optional[SocialMediaResponse] = None
    payment: Optional[PaymentResponse] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class EntityListResponse(BaseModel):
    """Entity list response with pagination."""

    items: List[EntityResponse]
    total: int
    page: int
    per_page: int
    total_pages: int
