"""Models package - exports all database models."""

from app.models.user import UserModel
from app.models.entity import EntityModel
from app.models.animal import AnimalModel
from app.models.adoption_request import AdoptionRequestModel
from app.models.favorite import FavoriteModel
from app.models.donation import DonationModel
from app.models.species import SpeciesModel
from app.models.breed import BreedModel
from app.models.size import SizeModel
from app.models.age_category import AgeCategoryModel
from app.models.password_reset_token import PasswordResetTokenModel

__all__ = [
    "UserModel",
    "EntityModel",
    "AnimalModel",
    "AdoptionRequestModel",
    "FavoriteModel",
    "DonationModel",
    "SpeciesModel",
    "BreedModel",
    "SizeModel",
    "AgeCategoryModel",
    "PasswordResetTokenModel",
]
