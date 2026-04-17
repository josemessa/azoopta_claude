"""Adoption request CRUD endpoints."""

import math
from datetime import datetime
from typing import Optional, List

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from app.database import get_db
from app.middleware.auth import get_current_user, get_current_user_optional, TokenPayload
from app.schemas.adoption_request import (
    AdoptionRequestCreate,
    AdoptionRequestResponse,
    AdoptionRequestListResponse,
    StatusUpdate,
    MessageCreate,
    MessageResponse,
    NoteCreate,
    NoteResponse,
)

router = APIRouter()

# Valid status transitions
VALID_STATUSES = {"new", "viewed", "in_progress", "attended", "rejected", "archived", "closed"}


def request_to_response(request_doc: dict) -> dict:
    """Convert adoption request document to response format."""
    return {
        "id": str(request_doc["_id"]),
        "pet": request_doc.get("pet", ""),
        "shelter": request_doc.get("shelter", ""),
        "applicant": request_doc.get("applicant", {}),
        "consent": request_doc.get("consent", False),
        "status": request_doc.get("status", "new"),
        "assigned_to": request_doc.get("assigned_to"),
        "read_by": request_doc.get("read_by", []),
        "first_viewed_at": request_doc.get("first_viewed_at"),
        "first_response_at": request_doc.get("first_response_at"),
        "counters": request_doc.get("counters", {"messages": 0, "notes": 0}),
        "meta": request_doc.get("meta"),
        "notes": request_doc.get("notes", []),
        "messages": request_doc.get("messages", []),
        "timeline": request_doc.get("timeline", []),
        "created_at": request_doc.get("created_at"),
        "updated_at": request_doc.get("updated_at"),
    }


def extract_meta_from_request(request: Request) -> dict:
    """Extract metadata from incoming request."""
    return {
        "ip": request.client.host if request.client else None,
        "user_agent": request.headers.get("user-agent"),
        "referer": request.headers.get("referer"),
        "source": request.query_params.get("source"),
    }


@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_adoption_request(
    adoption_request: AdoptionRequestCreate,
    current_user: Optional[TokenPayload] = Depends(get_current_user_optional),
    request: Request = None,
) -> dict:
    """Create a new adoption request (public or authenticated)."""
    db = get_db()

    # If authenticated, link user to applicant
    applicant_data = adoption_request.applicant.model_dump()
    if current_user and current_user.user_id:
        applicant_data["user"] = {
            "id": current_user.user_id,
            "name": current_user.user_id,
        }

    # Build request document
    request_doc = {
        "pet": adoption_request.pet,
        "shelter": adoption_request.shelter,
        "applicant": applicant_data,
        "consent": adoption_request.consent,
        "status": "new",
        "read_by": [],
        "counters": {"messages": 0, "notes": 0},
        "meta": extract_meta_from_request(request) if request else {},
        "notes": [],
        "messages": [],
        "timeline": [{"status": "new", "changed_at": datetime.utcnow()}],
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }

    result = await db.adoption_requests.insert_one(request_doc)
    created = await db.adoption_requests.find_one({"_id": result.inserted_id})

    return request_to_response(created)


@router.get("/", response_model=AdoptionRequestListResponse)
async def list_adoption_requests(
    shelter: Optional[str] = Query(None, description="Filter by shelter/entity ID"),
    pet: Optional[str] = Query(None, description="Filter by pet/animal ID"),
    status_filter: Optional[str] = Query(None, alias="status", description="Filter by status"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Items per page"),
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """List adoption requests for an entity (with optional status filter)."""
    db = get_db()

    # Build query - entities can only see their own requests
    query = {}
    if current_user.role == "entity" and current_user.entity_id:
        query["shelter"] = current_user.entity_id
    elif shelter:
        query["shelter"] = shelter

    if pet:
        query["pet"] = pet
    if status_filter:
        query["status"] = status_filter

    # Get total count
    total = await db.adoption_requests.count_documents(query)

    # Calculate pagination
    skip = (page - 1) * per_page
    total_pages = math.ceil(total / per_page) if total > 0 else 1

    # Fetch requests
    cursor = db.adoption_requests.find(query).skip(skip).limit(per_page).sort("created_at", -1)
    requests = await cursor.to_list(length=per_page)

    # Convert to response format
    items = [request_to_response(req) for req in requests]

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": total_pages,
    }


@router.get("/myrequests", response_model=AdoptionRequestListResponse)
async def get_my_requests(
    status_filter: Optional[str] = Query(None, alias="status", description="Filter by status"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Items per page"),
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Get current user's adoption requests."""
    db = get_db()

    if not current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    # Build query - find requests where applicant.user.id matches current user
    query = {"applicant.user.id": current_user.user_id}
    if status_filter:
        query["status"] = status_filter

    # Get total count
    total = await db.adoption_requests.count_documents(query)

    # Calculate pagination
    skip = (page - 1) * per_page
    total_pages = math.ceil(total / per_page) if total > 0 else 1

    # Fetch requests
    cursor = db.adoption_requests.find(query).skip(skip).limit(per_page).sort("created_at", -1)
    requests = await cursor.to_list(length=per_page)

    # Convert to response format
    items = [request_to_response(req) for req in requests]

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": total_pages,
    }


@router.get("/{request_id}", response_model=AdoptionRequestResponse)
async def get_adoption_request(
    request_id: str,
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Get adoption request details (marks as viewed)."""
    db = get_db()

    try:
        request_doc = await db.adoption_requests.find_one({"_id": ObjectId(request_id)})
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Adoption request not found",
        )

    if not request_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Adoption request not found",
        )

    # Track view - mark first viewed time and add to read_by
    now = datetime.utcnow()
    update_ops = {"$set": {"updated_at": now}}
    needs_first_viewed = False

    # Check if this is the first view
    if current_user.user_id not in request_doc.get("read_by", []):
        update_ops["$addToSet"] = {"read_by": current_user.user_id}
        needs_first_viewed = True

    if needs_first_viewed and not request_doc.get("first_viewed_at"):
        update_ops["$set"]["first_viewed_at"] = now

    # Update status from new to viewed if first view
    if request_doc.get("status") == "new":
        update_ops["$set"]["status"] = "viewed"
        update_ops["$push"] = {
            "timeline": {"status": "viewed", "changed_at": now, "changed_by": current_user.user_id}
        }

    await db.adoption_requests.update_one({"_id": ObjectId(request_id)}, update_ops)

    # Fetch updated request
    updated = await db.adoption_requests.find_one({"_id": ObjectId(request_id)})

    return request_to_response(updated)


@router.patch("/{request_id}/status")
async def update_adoption_request_status(
    request_id: str,
    status_update: StatusUpdate,
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Update adoption request status."""
    db = get_db()

    # Validate status
    if status_update.status not in VALID_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status. Must be one of: {', '.join(VALID_STATUSES)}",
        )

    try:
        request_doc = await db.adoption_requests.find_one({"_id": ObjectId(request_id)})
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Adoption request not found",
        )

    if not request_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Adoption request not found",
        )

    # Check authorization - entity can only update their own requests
    if current_user.role == "entity" and request_doc.get("shelter") != current_user.entity_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update this request",
        )

    now = datetime.utcnow()
    update_ops = {
        "$set": {
            "status": status_update.status,
            "updated_at": now,
        },
        "$push": {
            "timeline": {
                "status": status_update.status,
                "changed_at": now,
                "changed_by": current_user.user_id,
            }
        },
    }

    # Track first response time
    if status_update.status in ("in_progress", "attended") and not request_doc.get("first_response_at"):
        update_ops["$set"]["first_response_at"] = now

    await db.adoption_requests.update_one({"_id": ObjectId(request_id)}, update_ops)

    # Fetch updated request
    updated = await db.adoption_requests.find_one({"_id": ObjectId(request_id)})

    return request_to_response(updated)


@router.post("/{request_id}/messages")
async def add_message(
    request_id: str,
    message: MessageCreate,
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Add message to adoption request conversation."""
    db = get_db()

    try:
        request_doc = await db.adoption_requests.find_one({"_id": ObjectId(request_id)})
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Adoption request not found",
        )

    if not request_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Adoption request not found",
        )

    now = datetime.utcnow()
    message_doc = {
        "sender": current_user.user_id,
        "sender_type": current_user.role,
        "text": message.text,
        "timestamp": now,
        "read": False,
    }

    # Update counters and set first_response_at if first message from entity
    update_ops = {
        "$push": {"messages": message_doc},
        "$inc": {"counters.messages": 1},
        "$set": {"updated_at": now},
    }

    if current_user.role == "entity" and not request_doc.get("first_response_at"):
        update_ops["$set"]["first_response_at"] = now

    await db.adoption_requests.update_one({"_id": ObjectId(request_id)}, update_ops)

    # Fetch updated request
    updated = await db.adoption_requests.find_one({"_id": ObjectId(request_id)})

    return request_to_response(updated)


@router.post("/{request_id}/notes")
async def add_note(
    request_id: str,
    note: NoteCreate,
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Add internal note to adoption request."""
    db = get_db()

    try:
        request_doc = await db.adoption_requests.find_one({"_id": ObjectId(request_id)})
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Adoption request not found",
        )

    if not request_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Adoption request not found",
        )

    now = datetime.utcnow()
    note_doc = {
        "author": current_user.user_id,
        "text": note.text,
        "created_at": now,
    }

    update_ops = {
        "$push": {"notes": note_doc},
        "$inc": {"counters.notes": 1},
        "$set": {"updated_at": now},
    }

    await db.adoption_requests.update_one({"_id": ObjectId(request_id)}, update_ops)

    # Fetch updated request
    updated = await db.adoption_requests.find_one({"_id": ObjectId(request_id)})

    return request_to_response(updated)
