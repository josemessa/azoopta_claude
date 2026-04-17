"""Authentication service for JWT token management."""

from datetime import datetime, timedelta
from typing import Optional
import redis.asyncio as redis

from jose import jwt

from app.config import get_settings
from app.utils.security import generate_token, hash_token

settings = get_settings()

# Redis client singleton
_redis_client: Optional[redis.Redis] = None


async def get_redis_client() -> redis.Redis:
    """Get Redis client instance."""
    global _redis_client
    if _redis_client is None:
        _redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
    return _redis_client


def create_access_token(user_id: str, role: str, entity_id: Optional[str] = None) -> str:
    """Create a JWT access token."""
    expires_delta = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    expire = datetime.utcnow() + expires_delta

    payload = {
        "user_id": user_id,
        "role": role,
        "entity_id": entity_id,
        "exp": expire,
        "type": "access",
    }

    token = jwt.encode(
        payload,
        settings.ACCESS_TOKEN_SECRET,
        algorithm=settings.ACCESS_TOKEN_ALGORITHM,
    )
    return token


async def create_refresh_token(user_id: str) -> tuple[str, str]:
    """
    Create a refresh token and store its hash in Redis.
    Returns (raw_token, hashed_token).
    """
    raw_token = generate_token()
    hashed_token = hash_token(raw_token)

    # Store in Redis with TTL
    redis_client = await get_redis_client()
    ttl_seconds = settings.REFRESH_TOKEN_EXPIRE_MINUTES * 60

    await redis_client.setex(
        f"refresh_token:{hashed_token}",
        ttl_seconds,
        user_id,
    )

    return raw_token, hashed_token


async def verify_refresh_token(token: str) -> Optional[str]:
    """
    Verify a refresh token and rotate it (delete old, return user_id).
    Returns user_id if valid, None otherwise.
    """
    hashed_token = hash_token(token)

    redis_client = await get_redis_client()

    # Get user_id from Redis
    user_id = await redis_client.get(f"refresh_token:{hashed_token}")

    if user_id is None:
        return None

    # Delete the old token (rotation)
    await redis_client.delete(f"refresh_token:{hashed_token}")

    return user_id


async def revoke_refresh_token(token: str) -> bool:
    """Revoke a refresh token by deleting it from Redis."""
    hashed_token = hash_token(token)

    redis_client = await get_redis_client()
    result = await redis_client.delete(f"refresh_token:{hashed_token}")

    return result > 0
