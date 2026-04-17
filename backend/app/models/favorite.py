"""Favorite model for MongoDB."""

from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, Field


class FavoriteModel(BaseModel):
    """User favorite animals model."""

    id: Optional[str] = Field(default=None, alias="_id")
    user_id: str
    animals: List[str] = Field(default_factory=list)  # List of animal IDs
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {
        "populate_by_name": True,
        "arbitrary_types_allowed": True,
    }