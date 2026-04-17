"""Entity (Shelter) CRUD endpoints."""

import re
import math
from datetime import datetime
from typing import Optional
from bson import ObjectId

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.database import get_db
from app.middleware.auth import get_current_user, TokenPayload
from app.schemas.entity import (
    EntityCreate,
    EntityUpdate,
    EntityResponse,
    EntityListResponse,
)
from app.services.auth_service import create_access_token, create_refresh_token
from app.utils.security import hash_password, generate_token

router = APIRouter()


def generate_slug(name: str) -> str:
    """Generate a URL-friendly slug from entity name."""
    slug = name.lower().strip()
    slug = re.sub(r'[^\w\s-]', '', slug)
    slug = re.sub(r'[\s_-]+', '-', slug)
    slug = slug.strip('-')
    return slug


def slug_exists(db, slug: str, exclude_entity_id: Optional[str] = None) -> bool:
    """Check if slug already exists in database."""
    query = {"slug": slug}
    if exclude_entity_id:
        from bson import ObjectId
        query["_id"] = {"$ne": ObjectId(exclude_entity_id)}
    return db.entities.find_one(query) is not None


def ensure_unique_slug(db, base_slug: str, entity_id: Optional[str] = None) -> str:
    """Ensure slug is unique by appending a number if necessary."""
    slug = base_slug
    counter = 1
    while slug_exists(db, slug, entity_id):
        slug = f"{base_slug}-{counter}"
        counter += 1
    return slug


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register_entity(entity_data: EntityCreate) -> dict:
    """Register a new entity/shelter with manager credentials."""
    db = get_db()

    # Check if email already exists
    existing_entity = await db.entities.find_one({"email": entity_data.email})
    if existing_entity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    # Check CIF uniqueness if provided
    if entity_data.cif:
        existing_cif = await db.entities.find_one({"cif": entity_data.cif})
        if existing_cif:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CIF already registered",
            )

    # Generate or use provided slug
    base_slug = entity_data.slug if entity_data.slug else generate_slug(entity_data.name)
    slug = ensure_unique_slug(db, base_slug)

    # Generate verification token
    verification_token = generate_token()

    # Build entity document
    entity_dict = {
        "name": entity_data.name,
        "slug": slug,
        "agency_type": entity_data.agency_type,
        "cif": entity_data.cif,
        "description": entity_data.description,
        "email": entity_data.email,
        "phone": entity_data.phone,
        "logo": entity_data.logo,
        "images": entity_data.images,
        "location": entity_data.location.model_dump() if entity_data.location else None,
        "address": entity_data.address.model_dump() if entity_data.address else None,
        "manager": entity_data.manager.model_dump() if entity_data.manager else None,
        "social_media": entity_data.social_media.model_dump() if entity_data.social_media else None,
        "payment": entity_data.payment.model_dump() if entity_data.payment else None,
        "is_verified": False,
        "is_active": True,
        "verification_token": verification_token,
        "verification_expires": datetime.utcnow(),
        "role": "entity",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }

    # Create user-like credentials in users collection for login
    password_hash = hash_password(entity_data.password)
    user_dict = {
        "email": entity_data.email,
        "password_hash": password_hash,
        "first_name": entity_data.manager.name if entity_data.manager else None,
        "last_name": entity_data.manager.surname if entity_data.manager else None,
        "phone": entity_data.manager.phone if entity_data.manager else None,
        "role": "entity",
        "is_verified": False,
        "verification_token": verification_token,
        "preferred_language": "en",
        "favorites": [],
    }

    # Insert user first
    user_result = await db.users.insert_one(user_dict)
    user_id = str(user_result.inserted_id)

    # Add user_id reference to entity
    entity_dict["user_id"] = user_id

    # Insert entity
    entity_result = await db.entities.insert_one(entity_dict)
    entity_id = str(entity_result.inserted_id)

    # Update user with entity reference
    await db.users.update_one(
        {"_id": user_result.inserted_id},
        {"$set": {"entity_id": entity_id}}
    )

    return {
        "message": "Entity registered successfully",
        "entity_id": entity_id,
        "user_id": user_id,
        "slug": slug,
        "verification_token": verification_token,
    }


@router.get("/", response_model=EntityListResponse)
async def list_entities(
    province: Optional[str] = Query(None, description="Filter by province"),
    city: Optional[str] = Query(None, description="Filter by city"),
    active: Optional[bool] = Query(None, description="Filter by active status"),
    agency_type: Optional[str] = Query(None, description="Filter by agency type"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Items per page"),
) -> dict:
    """List entities with filtering and pagination."""
    db = get_db()

    # Build query
    query = {}
    if province:
        query["address.province"] = province
    if city:
        query["address.city"] = city
    if active is not None:
        query["is_active"] = active
    if agency_type:
        query["agency_type"] = agency_type

    # Get total count
    total = await db.entities.count_documents(query)

    # Calculate pagination
    skip = (page - 1) * per_page
    total_pages = math.ceil(total / per_page) if total > 0 else 1

    # Fetch entities
    cursor = db.entities.find(query).skip(skip).limit(per_page).sort("created_at", -1)
    entities = await cursor.to_list(length=per_page)

    # Convert to response format
    items = []
    for entity in entities:
        items.append({
            "id": str(entity["_id"]),
            "name": entity["name"],
            "slug": entity["slug"],
            "agency_type": entity.get("agency_type", "association"),
            "cif": entity.get("cif"),
            "description": entity.get("description"),
            "email": entity["email"],
            "phone": entity.get("phone"),
            "logo": entity.get("logo"),
            "images": entity.get("images", []),
            "is_verified": entity.get("is_verified", False),
            "is_active": entity.get("is_active", True),
            "location": entity.get("location"),
            "address": entity.get("address"),
            "manager": entity.get("manager"),
            "social_media": entity.get("social_media"),
            "payment": entity.get("payment"),
            "created_at": entity.get("created_at"),
            "updated_at": entity.get("updated_at"),
        })

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": total_pages,
    }


@router.get("/slug/{slug}", response_model=EntityResponse)
async def get_entity_by_slug(slug: str) -> dict:
    """Get entity by slug."""
    db = get_db()

    entity = await db.entities.find_one({"slug": slug})
    if not entity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Entity not found",
        )

    return {
        "id": str(entity["_id"]),
        "name": entity["name"],
        "slug": entity["slug"],
        "agency_type": entity.get("agency_type", "association"),
        "cif": entity.get("cif"),
        "description": entity.get("description"),
        "email": entity["email"],
        "phone": entity.get("phone"),
        "logo": entity.get("logo"),
        "images": entity.get("images", []),
        "is_verified": entity.get("is_verified", False),
        "is_active": entity.get("is_active", True),
        "location": entity.get("location"),
        "address": entity.get("address"),
        "manager": entity.get("manager"),
        "social_media": entity.get("social_media"),
        "payment": entity.get("payment"),
        "created_at": entity.get("created_at"),
        "updated_at": entity.get("updated_at"),
    }


@router.put("/{entity_id}", response_model=EntityResponse)
async def update_entity(
    entity_id: str,
    entity_update: EntityUpdate,
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Update entity (owner or admin only)."""
    db = get_db()

    # Find entity
    entity = await db.entities.find_one({"_id": ObjectId(entity_id)})
    if not entity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Entity not found",
        )

    # Check authorization: owner or admin
    is_owner = str(entity.get("user_id")) == current_user.user_id
    is_admin = current_user.role == "admin"

    if not is_owner and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update this entity",
        )

    # Build update document
    update_data = {}
    update_fields = entity_update.model_dump(exclude_none=True)

    for field, value in update_fields.items():
        if field in ("location", "address", "manager", "social_media", "payment"):
            if value:
                update_data[field] = value
        elif field == "name" and value is not None:
            # Regenerate slug when name changes
            new_slug = generate_slug(value)
            update_data["name"] = value
            update_data["slug"] = ensure_unique_slug(db, new_slug, entity_id)
        elif value is not None:
            update_data[field] = value

    if update_data:
        update_data["updated_at"] = datetime.utcnow()
        await db.entities.update_one(
            {"_id": ObjectId(entity_id)},
            {"$set": update_data},
        )

    # Fetch updated entity
    updated_entity = await db.entities.find_one({"_id": ObjectId(entity_id)})

    return {
        "id": str(updated_entity["_id"]),
        "name": updated_entity["name"],
        "slug": updated_entity["slug"],
        "agency_type": updated_entity.get("agency_type", "association"),
        "cif": updated_entity.get("cif"),
        "description": updated_entity.get("description"),
        "email": updated_entity["email"],
        "phone": updated_entity.get("phone"),
        "logo": updated_entity.get("logo"),
        "images": updated_entity.get("images", []),
        "is_verified": updated_entity.get("is_verified", False),
        "is_active": updated_entity.get("is_active", True),
        "location": updated_entity.get("location"),
        "address": updated_entity.get("address"),
        "manager": updated_entity.get("manager"),
        "social_media": updated_entity.get("social_media"),
        "payment": updated_entity.get("payment"),
        "created_at": updated_entity.get("created_at"),
        "updated_at": updated_entity.get("updated_at"),
    }


@router.get("/{entity_id}/animals")
async def get_entity_animals(
    entity_id: str,
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Items per page"),
) -> dict:
    """Get animals belonging to an entity."""
    db = get_db()

    # Verify entity exists
    entity = await db.entities.find_one({"_id": ObjectId(entity_id)})
    if not entity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Entity not found",
        )

    # Build query
    query = {"shelter_id": entity_id}

    # Get total count
    total = await db.animals.count_documents(query)

    # Calculate pagination
    skip = (page - 1) * per_page
    total_pages = math.ceil(total / per_page) if total > 0 else 1

    # Fetch animals
    cursor = db.animals.find(query).skip(skip).limit(per_page).sort("created_at", -1)
    animals = await cursor.to_list(length=per_page)

    # Convert to response format
    items = []
    for animal in animals:
        items.append({
            "id": str(animal["_id"]),
            "name": animal.get("name"),
            "species_id": animal.get("species_id"),
            "breed_id": animal.get("breed_id"),
            "size_id": animal.get("size_id"),
            "age": animal.get("age"),
            "gender": animal.get("gender"),
            "description": animal.get("description"),
            "images": animal.get("images", []),
            "status": animal.get("status"),
            "shelter_id": animal.get("shelter_id"),
        })

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": total_pages,
    }
