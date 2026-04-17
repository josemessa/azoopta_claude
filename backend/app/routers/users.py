"""User endpoints."""

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_db
from app.middleware.auth import get_current_user, TokenPayload
from app.schemas.user import UserResponse, UserUpdate, UserOverview

router = APIRouter()


@router.get("/me", response_model=UserResponse)
async def get_current_user_profile(
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Get current user profile."""
    db = get_db()

    user = await db.users.find_one({"_id": current_user.user_id})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return {
        "id": str(user["_id"]),
        "email": user["email"],
        "first_name": user.get("first_name"),
        "last_name": user.get("last_name"),
        "phone": user.get("phone"),
        "avatar": user.get("avatar"),
        "role": user.get("role", "user"),
        "is_verified": user.get("is_verified", False),
        "preferred_language": user.get("preferred_language", "en"),
        "created_at": user.get("created_at"),
        "updated_at": user.get("updated_at"),
    }


@router.put("/me", response_model=UserResponse)
async def update_current_user(
    user_update: UserUpdate,
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Update current user profile."""
    db = get_db()

    # Build update document
    update_data = {}
    if user_update.first_name is not None:
        update_data["first_name"] = user_update.first_name
    if user_update.last_name is not None:
        update_data["last_name"] = user_update.last_name
    if user_update.phone is not None:
        update_data["phone"] = user_update.phone
    if user_update.avatar is not None:
        update_data["avatar"] = user_update.avatar
    if user_update.preferred_language is not None:
        update_data["preferred_language"] = user_update.preferred_language
    if user_update.address is not None:
        address_dict = user_update.address.model_dump(exclude_none=True)
        if address_dict:
            update_data["address"] = address_dict

    if update_data:
        update_data["updated_at"] = datetime.utcnow()
        await db.users.update_one(
            {"_id": current_user.user_id},
            {"$set": update_data},
        )

    # Fetch updated user
    user = await db.users.find_one({"_id": current_user.user_id})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return {
        "id": str(user["_id"]),
        "email": user["email"],
        "first_name": user.get("first_name"),
        "last_name": user.get("last_name"),
        "phone": user.get("phone"),
        "avatar": user.get("avatar"),
        "role": user.get("role", "user"),
        "is_verified": user.get("is_verified", False),
        "preferred_language": user.get("preferred_language", "en"),
        "created_at": user.get("created_at"),
        "updated_at": user.get("updated_at"),
    }


@router.get("/me/overview", response_model=UserOverview)
async def get_user_overview(
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Get user stats/overview."""
    db = get_db()

    user_id = current_user.user_id

    # Get user
    user = await db.users.find_one({"_id": user_id})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    # Get favorites count
    favorites_count = await db.favorites.count_documents({"user_id": user_id})

    # Get adoption requests count
    adoption_requests_count = await db.adoption_requests.count_documents(
        {"applicant.user_id": user_id}
    )

    return {
        "id": str(user["_id"]),
        "email": user["email"],
        "first_name": user.get("first_name"),
        "last_name": user.get("last_name"),
        "favorites_count": favorites_count,
        "adoption_requests_count": adoption_requests_count,
    }
