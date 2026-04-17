"""Adoption request Pydantic schemas for request/response validation."""

from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, EmailStr


class UserRefSchema(BaseModel):
    """Reference to a user schema."""

    id: Optional[str] = None
    name: Optional[str] = None


class ApplicantBase(BaseModel):
    """Base applicant schema."""

    full_name: str
    email: EmailStr
    phone: Optional[str] = None
    message: str = ""
    lang: str = "en"


class ApplicantCreate(ApplicantBase):
    """Applicant creation schema."""

    user: Optional[UserRefSchema] = None


class ApplicantResponse(ApplicantBase):
    """Applicant response schema."""

    user: Optional[UserRefSchema] = None


class MessageBase(BaseModel):
    """Base message schema."""

    text: str


class MessageCreate(MessageBase):
    """Message creation schema."""

    pass


class MessageResponse(BaseModel):
    """Message response schema."""

    sender: str
    sender_type: str
    text: str
    timestamp: datetime
    read: bool = False


class NoteBase(BaseModel):
    """Base note schema."""

    text: str


class NoteCreate(NoteBase):
    """Note creation schema."""

    pass


class NoteResponse(BaseModel):
    """Note response schema."""

    author: str
    text: str
    created_at: datetime


class TimelineEventResponse(BaseModel):
    """Timeline event response schema."""

    status: str
    changed_at: datetime
    changed_by: Optional[str] = None


class CountersResponse(BaseModel):
    """Counters response schema."""

    messages: int = 0
    notes: int = 0


class MetaResponse(BaseModel):
    """Meta response schema."""

    ip: Optional[str] = None
    user_agent: Optional[str] = None
    referer: Optional[str] = None
    source: Optional[str] = None


class AdoptionRequestBase(BaseModel):
    """Base adoption request schema."""

    pet: str
    shelter: str
    consent: bool = False


class AdoptionRequestCreate(AdoptionRequestBase):
    """Adoption request creation schema."""

    applicant: ApplicantCreate


class AdoptionRequestUpdate(BaseModel):
    """Adoption request update schema."""

    assigned_to: Optional[str] = None


class StatusUpdate(BaseModel):
    """Status update schema."""

    status: str


class AdoptionRequestResponse(BaseModel):
    """Adoption request response schema."""

    id: str
    pet: str
    shelter: str
    applicant: ApplicantResponse
    consent: bool
    status: str
    assigned_to: Optional[str] = None
    read_by: List[str] = []
    first_viewed_at: Optional[datetime] = None
    first_response_at: Optional[datetime] = None
    counters: CountersResponse
    meta: Optional[MetaResponse] = None
    notes: List[NoteResponse] = []
    messages: List[MessageResponse] = []
    timeline: List[TimelineEventResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AdoptionRequestListResponse(BaseModel):
    """Adoption request list response schema."""

    items: List[AdoptionRequestResponse]
    total: int
    page: int
    per_page: int
    total_pages: int
