"""Favorite model for MongoDB."""

from datetime import datetime, UTC
from typing import Optional, List

from pydantic import BaseModel, Field


class FavoriteModel(BaseModel):
    """User favorite animals model."""

    id: Optional[str] = Field(default=None, alias="_id")
    user_id: str
    animals: List[str] = Field(default_factory=list)  # List of animal IDs
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(UTC))

    model_config = {
        "populate_by_name": True,
        "arbitrary_types_allowed": True,
    }