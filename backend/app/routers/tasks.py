from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user, require_project_member, require_project_admin

router = APIRouter(tags=["tasks"])


def _to_task_out(task: models.Task) -> schemas.TaskOut:
    is_overdue = bool(
        task.due_date
        and task.status != models.TaskStatusEnum.done
        and task.due_date < datetime.utcnow()
    )
    return schemas.TaskOut(
        id=task.id,
        project_id=task.project_id,
        title=task.title,
        description=task.description,
        priority=task.priority,
        status=task.status,
        due_date=task.due_date,
        assignee_id=task.assignee_id,
        assignee_name=task.assignee.name if task.assignee else None,
        created_by=task.created_by,
        created_at=task.created_at,
        updated_at=task.updated_at,
        is_overdue=is_overdue,
    )


@router.post("/api/projects/{project_id}/tasks", response_model=schemas.TaskOut, status_code=201)
def create_task(
    project_id: int,
    payload: schemas.TaskCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_project_admin(project_id, db, current_user)

    if payload.assignee_id:
        assignee_membership = (
            db.query(models.ProjectMember)
            .filter(
                models.ProjectMember.project_id == project_id,
                models.ProjectMember.user_id == payload.assignee_id,
            )
            .first()
        )
        if not assignee_membership:
            raise HTTPException(status_code=400, detail="Assignee must be a member of this project")

    task = models.Task(
        project_id=project_id,
        title=payload.title.strip(),
        description=payload.description,
        priority=payload.priority,
        due_date=payload.due_date,
        assignee_id=payload.assignee_id,
        created_by=current_user.id,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return _to_task_out(task)


@router.get("/api/projects/{project_id}/tasks", response_model=List[schemas.TaskOut])
def list_tasks(
    project_id: int,
    status_filter: Optional[str] = Query(None, alias="status"),
    assignee_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_project_member(project_id, db, current_user)

    q = db.query(models.Task).filter(models.Task.project_id == project_id)
    if status_filter:
        q = q.filter(models.Task.status == status_filter)
    if assignee_id:
        q = q.filter(models.Task.assignee_id == assignee_id)

    tasks = q.order_by(models.Task.created_at.desc()).all()
    return [_to_task_out(t) for t in tasks]


@router.get("/api/tasks/my", response_model=List[schemas.TaskOut])
def my_tasks(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    tasks = (
        db.query(models.Task)
        .filter(models.Task.assignee_id == current_user.id)
        .order_by(models.Task.due_date.asc().nullslast())
        .all()
    )
    return [_to_task_out(t) for t in tasks]


def _get_task_or_404(db: Session, task_id: int) -> models.Task:
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.put("/api/tasks/{task_id}", response_model=schemas.TaskOut)
def update_task(
    task_id: int,
    payload: schemas.TaskUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    task = _get_task_or_404(db, task_id)
    require_project_admin(task.project_id, db, current_user)

    data = payload.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)
    return _to_task_out(task)


@router.patch("/api/tasks/{task_id}/status", response_model=schemas.TaskOut)
def update_task_status(
    task_id: int,
    payload: schemas.TaskStatusUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    task = _get_task_or_404(db, task_id)
    membership = require_project_member(task.project_id, db, current_user)

    is_admin = membership.role == models.RoleEnum.admin
    is_assignee = task.assignee_id == current_user.id
    if not (is_admin or is_assignee):
        raise HTTPException(
            status_code=403,
            detail="Only an admin or the assigned member can update this task's status",
        )

    task.status = payload.status
    db.commit()
    db.refresh(task)
    return _to_task_out(task)


@router.delete("/api/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    task = _get_task_or_404(db, task_id)
    require_project_admin(task.project_id, db, current_user)

    db.delete(task)
    db.commit()
    return None
