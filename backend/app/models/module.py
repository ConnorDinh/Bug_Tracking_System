"""Module ORM model — component within a project used for grouping and risk prediction."""

from sqlalchemy import Column, Integer, String, ForeignKey
from app.database.database import Base


class Module(Base):
    """Project module/component stored in the `modules` table."""

    __tablename__ = "modules"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)