from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user, require_project_member, require_project_admin

router = APIRouter(prefix="/api/projects", tags=["projects"])


def _to_project_out(project: models.Project, my_role: str) -> schemas.ProjectOut:
    return schemas.ProjectOut(
        id=project.id,
        name=project.name,
        description=project.description,
        creator_id=project.creator_id,
        created_at=project.created_at,
        my_role=my_role,
        member_count=len(project.members),
    )


@router.post("", response_model=schemas.ProjectOut, status_code=201)
def create_project(
    payload: schemas.ProjectCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    project = models.Project(
        name=payload.name.strip(),
        description=payload.description,
        creator_id=current_user.id,
    )
    db.add(project)
    db.commit()
    db.refresh(project)

    membership = models.ProjectMember(
        project_id=project.id, user_id=current_user.id, role=models.RoleEnum.admin
    )
    db.add(membership)
    db.commit()
    db.refresh(project)

    return _to_project_out(project, my_role=models.RoleEnum.admin.value)


@router.get("", response_model=List[schemas.ProjectOut])
def list_my_projects(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    memberships = (
        db.query(models.ProjectMember)
        .filter(models.ProjectMember.user_id == current_user.id)
        .all()
    )
    return [_to_project_out(m.project, my_role=m.role.value) for m in memberships]


@router.get("/{project_id}", response_model=schemas.ProjectDetailOut)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    membership = require_project_member(project_id, db, current_user)
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    members_out = [
        schemas.MemberOut(
            id=m.id, user_id=m.user_id, name=m.user.name, email=m.user.email, role=m.role
        )
        for m in project.members
    ]
    out = _to_project_out(project, my_role=membership.role.value)
    return schemas.ProjectDetailOut(**out.model_dump(), members=members_out)


@router.post("/{project_id}/members", response_model=schemas.MemberOut, status_code=201)
def add_member(
    project_id: int,
    payload: schemas.MemberAdd,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_project_admin(project_id, db, current_user)

    user = db.query(models.User).filter(models.User.email == payload.email.lower()).first()
    if not user:
        raise HTTPException(status_code=404, detail="No user found with that email")

    existing = (
        db.query(models.ProjectMember)
        .filter(models.ProjectMember.project_id == project_id, models.ProjectMember.user_id == user.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="User is already a member of this project")

    membership = models.ProjectMember(project_id=project_id, user_id=user.id, role=payload.role)
    db.add(membership)
    db.commit()
    db.refresh(membership)

    return schemas.MemberOut(
        id=membership.id, user_id=user.id, name=user.name, email=user.email, role=membership.role
    )


@router.delete("/{project_id}/members/{user_id}", status_code=204)
def remove_member(
    project_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_project_admin(project_id, db, current_user)

    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if user_id == project.creator_id:
        raise HTTPException(status_code=400, detail="Cannot remove the project creator")

    membership = (
        db.query(models.ProjectMember)
        .filter(models.ProjectMember.project_id == project_id, models.ProjectMember.user_id == user_id)
        .first()
    )
    if not membership:
        raise HTTPException(status_code=404, detail="Member not found in this project")

    db.delete(membership)
    db.commit()
    return None
