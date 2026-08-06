from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user, require_project_member

router = APIRouter(prefix="/api/projects", tags=["dashboard"])


@router.get("/{project_id}/dashboard", response_model=schemas.DashboardOut)
def project_dashboard(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    require_project_member(project_id, db, current_user)

    tasks = db.query(models.Task).filter(models.Task.project_id == project_id).all()

    total = len(tasks)
    todo = sum(1 for t in tasks if t.status == models.TaskStatusEnum.todo)
    in_progress = sum(1 for t in tasks if t.status == models.TaskStatusEnum.in_progress)
    done = sum(1 for t in tasks if t.status == models.TaskStatusEnum.done)
    now = datetime.utcnow()
    overdue = sum(
        1 for t in tasks if t.due_date and t.status != models.TaskStatusEnum.done and t.due_date < now
    )

    tasks_per_user: dict = {}
    for t in tasks:
        key = t.assignee.name if t.assignee else "Unassigned"
        tasks_per_user[key] = tasks_per_user.get(key, 0) + 1

    return schemas.DashboardOut(
        total_tasks=total,
        todo=todo,
        in_progress=in_progress,
        done=done,
        overdue=overdue,
        tasks_per_user=tasks_per_user,
    )
