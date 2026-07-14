"""ORM model exports so `Base.metadata.create_all` registers every table."""

from app.models.user import User
from app.models.project import Project
from app.models.module import Module
from app.models.bug import Bug
from app.models.comment import Comment
from app.models.activity_log import ActivityLog