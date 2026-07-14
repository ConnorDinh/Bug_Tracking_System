"""ActivityLog ORM model — audit trail of bug field/status changes."""

from sqlalchemy import Column, Integer, String, ForeignKey, DateTime
from sqlalchemy.sql import func
from app.database.database import Base


class ActivityLog(Base):
    """Audit entry stored in the `activity_logs` table."""

    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    bug_id = Column(Integer, ForeignKey("bugs.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    action = Column(String, nullable=False)
    old_value = Column(String, nullable=True)
    new_value = Column(String, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())