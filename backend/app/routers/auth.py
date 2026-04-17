"""Authentication endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_db
from app.middleware.auth import get_current_user, TokenPayload
from app.models.user import UserModel
from app.schemas.user import UserCreate, UserResponse
from app.services.auth_service import (
    create_access_token,
    create_refresh_token,
    verify_refresh_token,
    revoke_refresh_token,
)
from app.utils.security import hash_password, verify_password, generate_token

router = APIRouter()


@router.post("/register")
async def register(user_data: UserCreate) -> dict:
    """Register a new user."""
    db = get_db()

    # Check if email already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    # Create user document
    verification_token = generate_token()

    user_dict = {
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "first_name": user_data.first_name,
        "last_name": user_data.last_name,
        "phone": user_data.phone,
        "role": user_data.role,
        "is_verified": False,
        "verification_token": verification_token,
        "preferred_language": user_data.preferred_language,
        "favorites": [],
    }

    result = await db.users.insert_one(user_dict)
    user_id = str(result.inserted_id)

    return {
        "message": "User registered successfully",
        "user_id": user_id,
        "verification_token": verification_token,
    }


@router.post("/login")
async def login(email: str, password: str) -> dict:
    """Login and return access + refresh tokens."""
    db = get_db()

    # Find user by email
    user = await db.users.find_one({"email": email})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    # Verify password
    if not verify_password(password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    user_id = str(user["_id"])
    role = user.get("role", "user")

    # Get entity_id if user is associated with an entity (shelter)
    entity_id = None
    if role == "admin" or role == "user":
        entity = await db.entities.find_one({"user_id": user_id})
        if entity:
            entity_id = str(entity["_id"])

    # Create tokens
    access_token = create_access_token(user_id, role, entity_id)
    refresh_token, _ = await create_refresh_token(user_id)

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user_id": user_id,
        "role": role,
    }


@router.post("/refresh")
async def refresh(refresh_token: str) -> dict:
    """Refresh access token using refresh token."""
    user_id = await verify_refresh_token(refresh_token)

    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    # Get user role
    db = get_db()
    user = await db.users.find_one({"_id": user_id})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    role = user.get("role", "user")

    # Get entity_id if user is associated with an entity
    entity_id = None
    if role == "admin" or role == "user":
        entity = await db.entities.find_one({"user_id": user_id})
        if entity:
            entity_id = str(entity["_id"])

    # Create new access token
    access_token = create_access_token(user_id, role, entity_id)

    # Create new refresh token (rotation)
    new_refresh_token, _ = await create_refresh_token(user_id)

    return {
        "access_token": access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
    }


@router.post("/logout")
async def logout(refresh_token: str, current_user: TokenPayload = Depends(get_current_user)) -> dict:
    """Logout by revoking refresh token."""
    revoked = await revoke_refresh_token(refresh_token)

    return {
        "message": "Logged out successfully",
        "token_revoked": revoked,
    }


@router.get("/me")
async def get_me(current_user: TokenPayload = Depends(get_current_user)) -> dict:
    """Get current user info."""
    db = get_db()

    user = await db.users.find_one({"_id": current_user.user_id})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return {
        "user_id": current_user.user_id,
        "email": user["email"],
        "role": current_user.role,
        "entity_id": current_user.entity_id,
    }
