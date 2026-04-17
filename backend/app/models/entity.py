"""Entity (Shelter) models for MongoDB."""

from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, Field


class LocationModel(BaseModel):
    """GeoJSON Point location model."""

    type: str = "Point"
    coordinates: List[float] = Field(default_factory=lambda: [0.0, 0.0])  # [lng, lat]


class AddressModel(BaseModel):
    """Entity address model."""

    street: Optional[str] = None
    number: Optional[str] = None
    city: Optional[str] = None
    province: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None


class ManagerModel(BaseModel):
    """Entity manager model."""

    name: Optional[str] = None
    surname: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None


class SocialMediaModel(BaseModel):
    """Entity social media model."""

    web: Optional[str] = None
    facebook: Optional[str] = None
    instagram: Optional[str] = None
    twitter: Optional[str] = None


class PaymentModel(BaseModel):
    """Entity payment information model."""

    paypal_email: Optional[str] = None
    stripe_account_id: Optional[str] = None


class EntityModel(BaseModel):
    """Entity/Shelter database model."""

    id: Optional[str] = Field(default=None, alias="_id")
    name: str
    slug: str
    agency_type: str = "association"  # association, foundation, municipal, particular
    cif: Optional[str] = None  # Tax identification number
    description: Optional[str] = None
    email: str
    phone: Optional[str] = None
    logo: Optional[str] = None
    images: List[str] = Field(default_factory=list)
    location: Optional[LocationModel] = None
    address: Optional[AddressModel] = None
    manager: Optional[ManagerModel] = None
    social_media: Optional[SocialMediaModel] = None
    payment: Optional[PaymentModel] = None
    is_verified: bool = False
    is_active: bool = True
    verification_token: Optional[str] = None
    verification_expires: Optional[datetime] = None
    role: str = "entity"
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {
        "populate_by_name": True,
        "arbitrary_types_allowed": True,
    }
