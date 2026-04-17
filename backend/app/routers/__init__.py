"""API Routers"""

from app.routers.auth import router as auth_router
from app.routers.users import router as users_router
from app.routers.favorites import router as favorites_router
from app.routers.dashboard import router as dashboard_router

__all__ = ["auth_router", "users_router", "favorites_router", "dashboard_router"]