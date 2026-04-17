"""Animal CRUD endpoints."""

import io
import logging
import math
from datetime import datetime
from typing import Optional, List
from bson import ObjectId

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, status
from PIL import Image

logger = logging.getLogger(__name__)

from app.database import get_db
from app.middleware.auth import get_current_user, TokenPayload
from app.middleware.upload import process_animal_image
from app.schemas.animal import (
    AnimalCreate,
    AnimalUpdate,
    AnimalResponse,
    AnimalListResponse,
    ImageCreate,
)
from app.models.animal import ImageModel

router = APIRouter()


def animal_to_response(animal: dict) -> dict:
    """Convert animal document to response format."""
    return {
        "id": str(animal["_id"]),
        "name": animal.get("name", ""),
        "species": animal.get("species", ""),
        "breed": animal.get("breed"),
        "size": animal.get("size", "medium"),
        "age": animal.get("age"),
        "gender": animal.get("gender", "unknown"),
        "description": animal.get("description"),
        "personality": animal.get("personality"),
        "medical": animal.get("medical"),
        "compatibility": animal.get("compatibility"),
        "special_needs": animal.get("special_needs"),
        "images": animal.get("images", []),
        "status": animal.get("status", 0),
        "shelter_id": animal.get("shelter_id", ""),
        "views": animal.get("views", 0),
        "adoption_count": animal.get("adoption_count", 0),
        "adopted_at": animal.get("adopted_at"),
        "created_at": animal.get("created_at"),
        "updated_at": animal.get("updated_at"),
        "published_at": animal.get("published_at"),
    }


async def check_animal_ownership(db, animal_id: str, current_user: TokenPayload) -> dict:
    """Check if user owns the animal or is admin."""
    animal = await db.animals.find_one({"_id": ObjectId(animal_id)})
    if not animal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Animal not found",
        )

    # Check ownership or admin
    is_owner = animal.get("shelter_id") == current_user.entity_id
    is_admin = current_user.role == "admin"

    if not is_owner and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to modify this animal",
        )

    return animal


@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_animal(
    name: str = Query(..., description="Animal name"),
    species: str = Query(..., description="Animal species"),
    breed: Optional[str] = Query(None, description="Animal breed"),
    size: str = Query("medium", description="Animal size"),
    gender: str = Query("unknown", description="Animal gender"),
    age_years: Optional[int] = Query(None, description="Age in years"),
    age_months: Optional[int] = Query(None, description="Age in months"),
    age_display: str = Query("", description="Age display text"),
    description: Optional[str] = Query(None, description="Animal description"),
    personality: Optional[str] = Query(None, description="Animal personality"),
    special_needs: Optional[str] = Query(None, description="Special needs"),
    status: int = Query(0, description="Animal status"),
    medical_neutered: bool = Query(False, description="Is neutered"),
    medical_vaccinated: bool = Query(False, description="Is vaccinated"),
    medical_microchipped: bool = Query(False, description="Is microchipped"),
    medical_chip_number: Optional[str] = Query(None, description="Chip number"),
    compat_dog_friendly: bool = Query(True, description="Dog friendly"),
    compat_cat_friendly: bool = Query(True, description="Cat friendly"),
    compat_kid_friendly: bool = Query(True, description="Kid friendly"),
    compat_activity_level: str = Query("medium", description="Activity level"),
    images: List[UploadFile] = File(default=[], description="Animal images"),
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Create a new animal (entity only, multipart with images)."""
    db = get_db()

    # Verify user is an entity
    if current_user.role != "entity" or not current_user.entity_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only entities can create animals",
        )

    # Process images if provided
    image_urls = []
    for i, image_file in enumerate(images):
        if image_file and image_file.filename:
            try:
                url = await process_animal_image(image_file)
                image_urls.append({
                    "url": url,
                    "is_primary": i == 0,
                    "order": i
                })
            except Exception as e:
                logger.warning(f"Failed to process image {image_file.filename}: {e}")

    # Build animal document
    animal_doc = {
        "name": name,
        "species": species,
        "breed": breed,
        "size": size,
        "gender": gender,
        "age": {
            "years": age_years,
            "months": age_months,
            "display": age_display,
        } if age_years or age_months or age_display else None,
        "description": description,
        "personality": personality,
        "medical": {
            "neutered": medical_neutered,
            "vaccinated": medical_vaccinated,
            "microchipped": medical_microchipped,
            "chip_number": medical_chip_number,
        },
        "compatibility": {
            "dog_friendly": compat_dog_friendly,
            "cat_friendly": compat_cat_friendly,
            "kid_friendly": compat_kid_friendly,
            "activity_level": compat_activity_level,
        },
        "special_needs": special_needs,
        "images": image_urls,
        "status": status,
        "shelter_id": current_user.entity_id,
        "views": 0,
        "adoption_count": 0,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
        "published_at": datetime.utcnow() if status == 1 else None,
    }

    result = await db.animals.insert_one(animal_doc)
    animal_id = str(result.inserted_id)

    # Fetch created animal
    created_animal = await db.animals.find_one({"_id": result.inserted_id})

    return animal_to_response(created_animal)


@router.get("/", response_model=AnimalListResponse)
async def list_animals(
    species: Optional[str] = Query(None, description="Filter by species"),
    breed: Optional[str] = Query(None, description="Filter by breed"),
    size: Optional[str] = Query(None, description="Filter by size"),
    gender: Optional[str] = Query(None, description="Filter by gender"),
    status: Optional[int] = Query(None, description="Filter by status"),
    shelter_id: Optional[str] = Query(None, description="Filter by shelter"),
    q: Optional[str] = Query(None, description="Search query"),
    min_age: Optional[int] = Query(None, description="Minimum age in years"),
    max_age: Optional[int] = Query(None, description="Maximum age in years"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Items per page"),
) -> dict:
    """List animals with filtering and pagination."""
    db = get_db()

    # Build query
    query = {}
    if species:
        query["species"] = species
    if breed:
        query["breed"] = breed
    if size:
        query["size"] = size
    if gender:
        query["gender"] = gender
    if status is not None:
        query["status"] = status
    if shelter_id:
        query["shelter_id"] = shelter_id
    if q:
        query["$text"] = {"$search": q}
    if min_age is not None or max_age is not None:
        age_query = {}
        if min_age is not None:
            age_query["$gte"] = min_age
        if max_age is not None:
            age_query["$lte"] = max_age
        query["age.years"] = age_query

    # Get total count
    total = await db.animals.count_documents(query)

    # Calculate pagination
    skip = (page - 1) * per_page
    total_pages = math.ceil(total / per_page) if total > 0 else 1

    # Fetch animals
    cursor = db.animals.find(query).skip(skip).limit(per_page).sort("created_at", -1)
    animals = await cursor.to_list(length=per_page)

    # Convert to response format
    items = [animal_to_response(animal) for animal in animals]

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": total_pages,
    }


@router.get("/{animal_id}", response_model=AnimalResponse)
async def get_animal(animal_id: str) -> dict:
    """Get animal details and increment views."""
    db = get_db()

    try:
        animal = await db.animals.find_one({"_id": ObjectId(animal_id)})
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Animal not found",
        )

    if not animal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Animal not found",
        )

    # Increment views
    await db.animals.update_one(
        {"_id": ObjectId(animal_id)},
        {"$inc": {"views": 1}}
    )

    return animal_to_response(animal)


@router.put("/{animal_id}", response_model=AnimalResponse)
async def update_animal(
    animal_id: str,
    animal_update: AnimalUpdate,
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Update animal (owner/admin only)."""
    db = get_db()

    # Check ownership
    animal = await check_animal_ownership(db, animal_id, current_user)

    # Build update document
    update_data = {}
    update_fields = animal_update.model_dump(exclude_none=True, exclude_unset=True)

    for field, value in update_fields.items():
        if field in ("age", "medical", "compatibility"):
            if value:
                update_data[field] = value
        elif field == "images":
            if value:
                update_data[field] = [img.model_dump() if hasattr(img, 'model_dump') else img for img in value]
        elif value is not None:
            update_data[field] = value

    if update_data:
        update_data["updated_at"] = datetime.utcnow()
        await db.animals.update_one(
            {"_id": ObjectId(animal_id)},
            {"$set": update_data},
        )

    # Fetch updated animal
    updated_animal = await db.animals.find_one({"_id": ObjectId(animal_id)})

    return animal_to_response(updated_animal)


@router.delete("/{animal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_animal(
    animal_id: str,
    current_user: TokenPayload = Depends(get_current_user),
) -> None:
    """Delete animal (owner/admin only)."""
    db = get_db()

    # Check ownership
    await check_animal_ownership(db, animal_id, current_user)

    # Delete animal
    await db.animals.delete_one({"_id": ObjectId(animal_id)})
