"""Bug ORM model — core defect record with status, severity, assignment, and timestamps."""

from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from app.database.database import Base
from sqlalchemy.sql import func


class Bug(Base):
    """Bug report stored in the `bugs` table."""

    __tablename__ = "bugs"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    
    severity = Column(String, default="medium")
    priority = Column(String, default="medium")
    status = Column(String, default="open")

    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    module_id = Column(Integer, ForeignKey("modules.id"), nullable=False)

    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    resolved_at = Column(DateTime(timezone=True), nullable=True)