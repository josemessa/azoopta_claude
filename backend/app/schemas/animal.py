"""Animal Pydantic schemas for request/response validation."""

from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, Field


class AgeBase(BaseModel):
    """Base age schema."""

    years: Optional[int] = None
    months: Optional[int] = None
    display: str = ""


class AgeCreate(AgeBase):
    """Age creation schema."""

    pass


class AgeUpdate(BaseModel):
    """Age update schema."""

    years: Optional[int] = None
    months: Optional[int] = None
    display: Optional[str] = None


class AgeResponse(AgeBase):
    """Age response schema."""

    pass


class MedicalBase(BaseModel):
    """Base medical schema."""

    neutered: bool = False
    vaccinated: bool = False
    microchipped: bool = False
    chip_number: Optional[str] = None


class MedicalCreate(MedicalBase):
    """Medical creation schema."""

    pass


class MedicalUpdate(BaseModel):
    """Medical update schema."""

    neutered: Optional[bool] = None
    vaccinated: Optional[bool] = None
    microchipped: Optional[bool] = None
    chip_number: Optional[str] = None


class MedicalResponse(MedicalBase):
    """Medical response schema."""

    pass


class CompatibilityBase(BaseModel):
    """Base compatibility schema."""

    dog_friendly: bool = True
    cat_friendly: bool = True
    kid_friendly: bool = True
    activity_level: str = "medium"


class CompatibilityCreate(CompatibilityBase):
    """Compatibility creation schema."""

    pass


class CompatibilityUpdate(BaseModel):
    """Compatibility update schema."""

    dog_friendly: Optional[bool] = None
    cat_friendly: Optional[bool] = None
    kid_friendly: Optional[bool] = None
    activity_level: Optional[str] = None


class CompatibilityResponse(CompatibilityBase):
    """Compatibility response schema."""

    pass


class ImageBase(BaseModel):
    """Base image schema."""

    url: str
    is_primary: bool = False
    order: int = 0


class ImageCreate(ImageBase):
    """Image creation schema."""

    pass


class ImageUpdate(BaseModel):
    """Image update schema."""

    url: Optional[str] = None
    is_primary: Optional[bool] = None
    order: Optional[int] = None


class ImageResponse(ImageBase):
    """Image response schema."""

    pass


class AnimalBase(BaseModel):
    """Base animal schema."""

    name: str
    species: str
    breed: Optional[str] = None
    size: str = "medium"
    gender: str = "unknown"
    description: Optional[str] = None
    personality: Optional[str] = None
    special_needs: Optional[str] = None
    status: int = 0


class AnimalCreate(AnimalBase):
    """Animal creation schema."""

    age: Optional[AgeCreate] = None
    medical: Optional[MedicalCreate] = None
    compatibility: Optional[CompatibilityCreate] = None
    images: Optional[List[ImageCreate]] = None


class AnimalUpdate(BaseModel):
    """Animal update schema."""

    name: Optional[str] = None
    species: Optional[str] = None
    breed: Optional[str] = None
    size: Optional[str] = None
    age: Optional[AgeUpdate] = None
    gender: Optional[str] = None
    description: Optional[str] = None
    personality: Optional[str] = None
    medical: Optional[MedicalUpdate] = None
    compatibility: Optional[CompatibilityUpdate] = None
    special_needs: Optional[str] = None
    images: Optional[List[ImageCreate]] = None
    status: Optional[int] = None


class AnimalResponse(BaseModel):
    """Animal response schema."""

    id: str
    name: str
    species: str
    breed: Optional[str] = None
    size: str
    age: Optional[AgeResponse] = None
    gender: str
    description: Optional[str] = None
    personality: Optional[str] = None
    medical: Optional[MedicalResponse] = None
    compatibility: Optional[CompatibilityResponse] = None
    special_needs: Optional[str] = None
    images: List[ImageResponse] = []
    status: int
    shelter_id: str
    views: int = 0
    adoption_count: int = 0
    adopted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class AnimalListResponse(BaseModel):
    """Animal list response schema."""

    items: List[AnimalResponse]
    total: int
    page: int
    per_page: int
    total_pages: int
