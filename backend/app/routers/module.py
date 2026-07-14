"""Module CRUD routes (JWT required). Create/update validate that the project exists."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.dependencies import get_current_user
from app.core.authorization import require_role
from app.core.roles import Role
from app.models.module import Module
from app.models.project import Project
from app.schemas.module import ModuleCreate, ModuleUpdate, ModuleResponse

router = APIRouter(
    prefix="/modules",
    tags=["Modules"],
    dependencies=[Depends(get_current_user)],
)


@router.post("/", response_model=ModuleResponse, dependencies=[Depends(require_role(Role.ADMIN))])
def create_module(module: ModuleCreate, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == module.project_id).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    new_module = Module(
        name=module.name,
        project_id=module.project_id
    )

    db.add(new_module)
    db.commit()
    db.refresh(new_module)

    return new_module


@router.get("/", response_model=list[ModuleResponse])
def get_modules(db: Session = Depends(get_db)):
    return db.query(Module).all()


@router.get("/{module_id}", response_model=ModuleResponse)
def get_module(module_id: int, db: Session = Depends(get_db)):
    module = db.query(Module).filter(Module.id == module_id).first()

    if not module:
        raise HTTPException(status_code=404, detail="Module not found")

    return module


@router.put(
    "/{module_id}",
    response_model=ModuleResponse,
    dependencies=[Depends(require_role(Role.ADMIN))],
)
def update_module(
    module_id: int,
    updated_module: ModuleUpdate,
    db: Session = Depends(get_db)
):
    module = db.query(Module).filter(Module.id == module_id).first()

    if not module:
        raise HTTPException(status_code=404, detail="Module not found")

    if updated_module.project_id is not None:
        project = db.query(Project).filter(Project.id == updated_module.project_id).first()

        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

        module.project_id = updated_module.project_id

    if updated_module.name is not None:
        module.name = updated_module.name

    db.commit()
    db.refresh(module)

    return module


@router.delete("/{module_id}", dependencies=[Depends(require_role(Role.ADMIN))])
def delete_module(module_id: int, db: Session = Depends(get_db)):
    module = db.query(Module).filter(Module.id == module_id).first()

    if not module:
        raise HTTPException(status_code=404, detail="Module not found")

    db.delete(module)
    db.commit()

    return {"message": "Module deleted successfully"}