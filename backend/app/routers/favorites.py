"""Favorites endpoints."""

from datetime import datetime, UTC
from typing import Optional, List

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_db
from app.middleware.auth import get_current_user, TokenPayload

router = APIRouter()


def favorite_to_response(favorite_doc: dict) -> dict:
    """Convert favorite document to response format."""
    return {
        "id": str(favorite_doc["_id"]),
        "user_id": favorite_doc.get("user_id", ""),
        "animals": favorite_doc.get("animals", []),
        "created_at": favorite_doc.get("created_at"),
        "updated_at": favorite_doc.get("updated_at"),
    }


@router.get("/", response_model=dict)
async def get_user_favorites(
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Get user's favorites with animal details."""
    db = get_db()

    if not current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    # Find or create favorites document
    favorite_doc = await db.favorites.find_one({"user_id": current_user.user_id})

    if not favorite_doc:
        # Create empty favorites for user
        favorite_doc = {
            "_id": None,
            "user_id": current_user.user_id,
            "animals": [],
            "created_at": datetime.now(UTC),
            "updated_at": datetime.now(UTC),
        }
        return {
            "id": None,
            "user_id": current_user.user_id,
            "animals": [],
            "created_at": favorite_doc["created_at"],
            "updated_at": favorite_doc["updated_at"],
            "animal_details": [],
        }

    # Get animal details for each favorited animal
    animal_ids = favorite_doc.get("animals", [])
    animal_details = []

    for animal_id in animal_ids:
        try:
            animal = await db.animals.find_one({"_id": ObjectId(animal_id)})
            if animal:
                animal_details.append({
                    "id": str(animal["_id"]),
                    "name": animal.get("name", ""),
                    "species": animal.get("species", ""),
                    "breed": animal.get("breed"),
                    "size": animal.get("size", "medium"),
                    "gender": animal.get("gender", "unknown"),
                    "images": animal.get("images", []),
                    "status": animal.get("status", 0),
                    "shelter_id": animal.get("shelter_id", ""),
                })
        except InvalidId:
            # Skip invalid animal IDs
            continue

    return {
        "id": str(favorite_doc["_id"]) if favorite_doc.get("_id") else None,
        "user_id": favorite_doc.get("user_id", ""),
        "animals": favorite_doc.get("animals", []),
        "created_at": favorite_doc.get("created_at"),
        "updated_at": favorite_doc.get("updated_at"),
        "animal_details": animal_details,
    }


@router.post("/{animal_id}", status_code=status.HTTP_201_CREATED)
async def add_favorite(
    animal_id: str,
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Add animal to favorites."""
    db = get_db()

    if not current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    # Verify animal exists
    try:
        animal = await db.animals.find_one({"_id": ObjectId(animal_id)})
    except InvalidId:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Animal not found",
        )

    if not animal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Animal not found",
        )

    # Find or create favorites document
    favorite_doc = await db.favorites.find_one({"user_id": current_user.user_id})

    if not favorite_doc:
        # Create new favorites document
        favorite_doc = {
            "user_id": current_user.user_id,
            "animals": [animal_id],
            "created_at": datetime.now(UTC),
            "updated_at": datetime.now(UTC),
        }
        result = await db.favorites.insert_one(favorite_doc)
        favorite_doc["_id"] = result.inserted_id
    else:
        # Add to existing favorites if not already present
        if animal_id not in favorite_doc.get("animals", []):
            await db.favorites.update_one(
                {"user_id": current_user.user_id},
                {
                    "$addToSet": {"animals": animal_id},
                    "$set": {"updated_at": datetime.now(UTC)},
                },
            )
            favorite_doc = await db.favorites.find_one({"user_id": current_user.user_id})

    return favorite_to_response(favorite_doc)


@router.delete("/{animal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_favorite(
    animal_id: str,
    current_user: TokenPayload = Depends(get_current_user),
) -> None:
    """Remove animal from favorites."""
    db = get_db()

    if not current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    # Verify animal_id is valid ObjectId
    try:
        ObjectId(animal_id)
    except InvalidId:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Animal not found",
        )

    # Remove from favorites
    await db.favorites.update_one(
        {"user_id": current_user.user_id},
        {
            "$pull": {"animals": animal_id},
            "$set": {"updated_at": datetime.now(UTC)},
        },
    )


@router.post("/{animal_id}/toggle", status_code=status.HTTP_200_OK)
async def toggle_favorite(
    animal_id: str,
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Toggle animal favorite status."""
    db = get_db()

    if not current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    # Verify animal exists
    try:
        animal = await db.animals.find_one({"_id": ObjectId(animal_id)})
    except InvalidId:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Animal not found",
        )

    if not animal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Animal not found",
        )

    # Find favorites document
    favorite_doc = await db.favorites.find_one({"user_id": current_user.user_id})

    if not favorite_doc:
        # Create new favorites document with this animal
        favorite_doc = {
            "user_id": current_user.user_id,
            "animals": [animal_id],
            "created_at": datetime.now(UTC),
            "updated_at": datetime.now(UTC),
        }
        result = await db.favorites.insert_one(favorite_doc)
        favorite_doc["_id"] = result.inserted_id
        is_favorited = True
    elif animal_id in favorite_doc.get("animals", []):
        # Remove from favorites
        await db.favorites.update_one(
            {"user_id": current_user.user_id},
            {
                "$pull": {"animals": animal_id},
                "$set": {"updated_at": datetime.now(UTC)},
            },
        )
        is_favorited = False
        favorite_doc = await db.favorites.find_one({"user_id": current_user.user_id})
    else:
        # Add to favorites
        await db.favorites.update_one(
            {"user_id": current_user.user_id},
            {
                "$addToSet": {"animals": animal_id},
                "$set": {"updated_at": datetime.now(UTC)},
            },
        )
        is_favorited = True
        favorite_doc = await db.favorites.find_one({"user_id": current_user.user_id})

    return {
        "is_favorited": is_favorited,
        "favorite": favorite_to_response(favorite_doc) if favorite_doc else None,
    }