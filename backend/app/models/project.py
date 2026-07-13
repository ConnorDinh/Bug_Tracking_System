"""Project ORM model — top-level container for modules and bugs."""

from sqlalchemy import Column, Integer, String, DateTime
from app.database.database import Base


class Project(Base):
    """Software project stored in the `projects` table."""

    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)