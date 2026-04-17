"""MongoDB async database connection using Motor."""

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.config import get_settings

settings = get_settings()

_client: AsyncIOMotorClient | None = None
_db: AsyncIOMotorDatabase | None = None


async def connect_db() -> None:
    """Connect to MongoDB and create indexes."""
    global _client, _db
    _client = AsyncIOMotorClient(settings.MONGODB_URI)
    _db = _client[settings.MONGODB_DB_NAME]
    await create_indexes()


async def close_db() -> None:
    """Close the MongoDB connection."""
    global _client
    if _client is not None:
        _client.close()
        _client = None


async def create_indexes() -> None:
    """Create all required indexes for collections."""
    db = get_db()

    # users: email (unique)
    await db.users.create_index("email", unique=True)

    # entities: email (unique), slug (unique), cif (unique, sparse), location (2dsphere), isActive
    await db.entities.create_index("email", unique=True)
    await db.entities.create_index("slug", unique=True)
    await db.entities.create_index("cif", unique=True, sparse=True)
    await db.entities.create_index([("location", "2dsphere")])
    await db.entities.create_index("isActive")

    # animals: shelter_id, status, species_id, breed_id, size_id, text index on name+description
    await db.animals.create_index("shelter_id")
    await db.animals.create_index("status")
    await db.animals.create_index("species_id")
    await db.animals.create_index("breed_id")
    await db.animals.create_index("size_id")
    await db.animals.create_index(
        [("name", "text"), ("description", "text")],
        name="animals_text_index"
    )

    # adoption_requests: shelter, pet, applicant.email
    await db.adoption_requests.create_index("shelter")
    await db.adoption_requests.create_index("pet")
    await db.adoption_requests.create_index("applicant.email")

    # password_reset_tokens: expiresAt (TTL index with expireAfterSeconds=0)
    await db.password_reset_tokens.create_index(
        "expiresAt",
        expireAfterSeconds=0
    )

    # favorites: user_id (unique)
    await db.favorites.create_index("user_id", unique=True)


def get_db() -> AsyncIOMotorDatabase:
    """Return the database instance."""
    if _db is None:
        raise RuntimeError("Database not initialized. Call connect_db() first.")
    return _db
