"""Dashboard stats endpoints for shelters."""

from datetime import datetime, timedelta
from typing import Optional

from bson import ObjectId
from fastapi import APIRouter, Depends, Query

from app.database import get_db
from app.middleware.auth import get_current_user, TokenPayload

router = APIRouter()


@router.get("/stats", status_code=200)
async def get_shelter_stats(
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Get shelter stats: animals by status, views, requests by status."""
    db = get_db()

    # Only entities can access dashboard stats
    if current_user.role != "entity" or not current_user.entity_id:
        return {
            "animals_by_status": {},
            "total_animals": 0,
            "total_views": 0,
            "requests_by_status": {},
            "total_requests": 0,
        }

    shelter_id = current_user.entity_id

    # Get animals count by status
    animals_by_status = {}
    status_pipeline = [
        {"$match": {"shelter_id": shelter_id}},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}},
    ]
    async for status_doc in db.animals.aggregate(status_pipeline):
        status_value = status_doc["_id"]
        count = status_doc["count"]
        animals_by_status[str(status_value)] = count

    # Get total animals
    total_animals = await db.animals.count_documents({"shelter_id": shelter_id})

    # Get total views
    view_pipeline = [
        {"$match": {"shelter_id": shelter_id}},
        {"$group": {"_id": None, "total_views": {"$sum": "$views"}}},
    ]
    view_result = await db.animals.aggregate(view_pipeline).to_list(length=1)
    total_views = view_result[0]["total_views"] if view_result else 0

    # Get requests count by status
    requests_by_status = {}
    request_pipeline = [
        {"$match": {"shelter": shelter_id}},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}},
    ]
    async for status_doc in db.adoption_requests.aggregate(request_pipeline):
        status_value = status_doc["_id"]
        count = status_doc["count"]
        requests_by_status[status_value] = count

    # Get total requests
    total_requests = await db.adoption_requests.count_documents({"shelter": shelter_id})

    return {
        "animals_by_status": animals_by_status,
        "total_animals": total_animals,
        "total_views": total_views,
        "requests_by_status": requests_by_status,
        "total_requests": total_requests,
    }


@router.get("/recent-requests", status_code=200)
async def get_recent_requests(
    limit: int = Query(10, ge=1, le=50, description="Number of requests to return"),
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Get recent adoption requests for the shelter."""
    db = get_db()

    # Only entities can access dashboard
    if current_user.role != "entity" or not current_user.entity_id:
        return {"items": [], "total": 0}

    shelter_id = current_user.entity_id

    # Get recent requests
    cursor = db.adoption_requests.find({"shelter": shelter_id}).sort("created_at", -1).limit(limit)
    requests = await cursor.to_list(length=limit)

    # Get total count
    total = await db.adoption_requests.count_documents({"shelter": shelter_id})

    # Format response
    items = []
    for req in requests:
        # Get animal info
        animal_info = None
        if req.get("pet"):
            try:
                animal = await db.animals.find_one({"_id": ObjectId(req["pet"])})
                if animal:
                    animal_info = {
                        "id": str(animal["_id"]),
                        "name": animal.get("name", ""),
                        "species": animal.get("species", ""),
                    }
            except Exception:
                pass

        items.append({
            "id": str(req["_id"]),
            "pet": req.get("pet", ""),
            "animal": animal_info,
            "applicant": req.get("applicant", {}),
            "status": req.get("status", "new"),
            "created_at": req.get("created_at"),
        })

    return {
        "items": items,
        "total": total,
    }


@router.get("/top-animals", status_code=200)
async def get_top_animals(
    sort_by: str = Query("views", description="Sort by: views or requests"),
    limit: int = Query(10, ge=1, le=50, description="Number of animals to return"),
    current_user: TokenPayload = Depends(get_current_user),
) -> dict:
    """Get top animals by views or adoption requests."""
    db = get_db()

    # Only entities can access dashboard
    if current_user.role != "entity" or not current_user.entity_id:
        return {"items": [], "total": 0}

    shelter_id = current_user.entity_id

    # Determine sort field
    sort_field = "views" if sort_by == "views" else "adoption_count"

    # Get top animals
    cursor = db.animals.find({"shelter_id": shelter_id}).sort(sort_field, -1).limit(limit)
    animals = await cursor.to_list(length=limit)

    # Get total count
    total = await db.animals.count_documents({"shelter_id": shelter_id})

    # Format response
    items = []
    for animal in animals:
        items.append({
            "id": str(animal["_id"]),
            "name": animal.get("name", ""),
            "species": animal.get("species", ""),
            "breed": animal.get("breed"),
            "status": animal.get("status", 0),
            "views": animal.get("views", 0),
            "adoption_count": animal.get("adoption_count", 0),
            "images": animal.get("images", [])[:1] if animal.get("images") else [],
        })

    return {
        "items": items,
        "total": total,
        "sort_by": sort_by,
    }