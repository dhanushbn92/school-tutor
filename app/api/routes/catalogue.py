"""Public list of what the platform holds. No sign-in: it feeds the page linked
from the foot of the welcome screen, and returns names and counts only."""

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.catalogue import CatalogueRead
from app.services import catalogue_service

router = APIRouter(prefix="/catalogue", tags=["catalogue"])


@router.get("", response_model=CatalogueRead)
def get_catalogue(response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "public, max-age=300"
    return catalogue_service.get_catalogue(db)
