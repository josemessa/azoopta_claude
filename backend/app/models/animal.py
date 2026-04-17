"""Animal model for MongoDB."""

from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, Field


class AgeModel(BaseModel):
    """Animal age model."""

    years: Optional[int] = None
    months: Optional[int] = None
    display: str = ""


class MedicalModel(BaseModel):
    """Animal medical information model."""

    neutered: bool = False
    vaccinated: bool = False
    microchipped: bool = False
    chip_number: Optional[str] = None


class CompatibilityModel(BaseModel):
    """Animal compatibility with other animals and children."""

    dog_friendly: bool = True
    cat_friendly: bool = True
    kid_friendly: bool = True
    activity_level: str = "medium"  # low, medium, high


class ImageModel(BaseModel):
    """Animal image model."""

    url: str
    is_primary: bool = False
    order: int = 0


class AnimalModel(BaseModel):
    """Animal database model."""

    id: Optional[str] = Field(default=None, alias="_id")
    name: str
    species: str
    breed: Optional[str] = None
    size: str = "medium"  # small, medium, large, xlarge
    age: Optional[AgeModel] = None
    gender: str = "unknown"  # male, female, unknown
    description: Optional[str] = None
    personality: Optional[str] = None
    medical: Optional[MedicalModel] = None
    compatibility: Optional[CompatibilityModel] = None
    special_needs: Optional[str] = None
    images: List[ImageModel] = Field(default_factory=list)
    status: int = 0  # 0=draft, 1=available, 2=reserved, 3=adopted, 4=medical
    shelter_id: str
    views: int = 0
    adoption_count: int = 0
    adopted_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    published_at: Optional[datetime] = None

    model_config = {
        "populate_by_name": True,
        "arbitrary_types_allowed": True,
    }
