"""Adoption request models for MongoDB."""

from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, Field


class UserRefModel(BaseModel):
    """Reference to a user."""

    id: Optional[str] = None
    name: Optional[str] = None


class ApplicantModel(BaseModel):
    """Adoption request applicant model."""

    user: Optional[UserRefModel] = None  # Authenticated user reference
    full_name: str
    email: str
    phone: Optional[str] = None
    message: str = ""
    lang: str = "en"


class MessageModel(BaseModel):
    """Chat message in adoption conversation."""

    sender: str  # "user" or entity id
    sender_type: str = "user"  # "user" or "entity"
    text: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    read: bool = False


class NoteModel(BaseModel):
    """Internal note on adoption request."""

    author: str  # user id
    text: str
    created_at: datetime = Field(default_factory=datetime.utcnow)


class TimelineEventModel(BaseModel):
    """Timeline event for status changes."""

    status: str
    changed_at: datetime = Field(default_factory=datetime.utcnow)
    changed_by: Optional[str] = None


class CountersModel(BaseModel):
    """Request counters."""

    messages: int = 0
    notes: int = 0


class MetaModel(BaseModel):
    """Request metadata - tracking info."""

    ip: Optional[str] = None
    user_agent: Optional[str] = None
    referer: Optional[str] = None
    source: Optional[str] = None


class AdoptionRequestModel(BaseModel):
    """Adoption request database model."""

    id: Optional[str] = Field(default=None, alias="_id")
    pet: str  # Animal ID
    shelter: str  # Entity ID
    applicant: ApplicantModel
    consent: bool = False
    status: str = "new"  # new, viewed, in_progress, attended, rejected, archived, closed
    assigned_to: Optional[str] = None  # User ID assigned to handle request
    read_by: List[str] = Field(default_factory=list)  # User IDs who have viewed
    first_viewed_at: Optional[datetime] = None
    first_response_at: Optional[datetime] = None
    counters: CountersModel = Field(default_factory=CountersModel)
    meta: Optional[MetaModel] = None
    notes: List[NoteModel] = Field(default_factory=list)
    messages: List[MessageModel] = Field(default_factory=list)
    timeline: List[TimelineEventModel] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {
        "populate_by_name": True,
        "arbitrary_types_allowed": True,
    }
