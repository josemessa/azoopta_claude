"""FastAPI application main module."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.config import get_settings

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan context manager."""
    # Startup
    yield
    # Shutdown


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

# Middleware
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
from app.routers import (
    adoptions,
    ages,
    animals,
    auth,
    dashboard,
    donations,
    entities,
    favorites,
    mail,
    species,
    breeds,
    sizes,
    stats,
    users,
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(users.router, prefix="/api/users", tags=["users"])
app.include_router(entities.router, prefix="/api/entities", tags=["entities"])
app.include_router(animals.router, prefix="/api/animals", tags=["animals"])
app.include_router(adoptions.router, prefix="/api/adoptions", tags=["adoptions"])
app.include_router(favorites.router, prefix="/api/favorites", tags=["favorites"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])
app.include_router(species.router, prefix="/api/species", tags=["species"])
app.include_router(breeds.router, prefix="/api/breeds", tags=["breeds"])
app.include_router(sizes.router, prefix="/api/sizes", tags=["sizes"])
app.include_router(ages.router, prefix="/api/ages", tags=["ages"])
app.include_router(stats.router, prefix="/api/stats", tags=["stats"])
app.include_router(donations.router, prefix="/api/donations", tags=["donations"])
app.include_router(mail.router, prefix="/api/mail", tags=["mail"])


@app.get("/")
async def root():
    """Root endpoint."""
    return {"message": "Welcome to Azoopta API", "version": settings.APP_VERSION}


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {"status": "healthy"}
