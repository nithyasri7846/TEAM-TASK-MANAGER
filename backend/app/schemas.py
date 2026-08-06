from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, EmailStr, Field

from .models import RoleEnum, TaskStatusEnum, TaskPriorityEnum


# ---------- Auth / Users ----------

class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Projects ----------

class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: Optional[str] = None


class MemberAdd(BaseModel):
    email: EmailStr
    role: RoleEnum = RoleEnum.member


class MemberOut(BaseModel):
    id: int
    user_id: int
    name: str
    email: EmailStr
    role: RoleEnum

    class Config:
        from_attributes = True


class ProjectOut(BaseModel):
    id: int
    name: str
    description: Optional[str]
    creator_id: int
    created_at: datetime
    my_role: Optional[str] = None
    member_count: int = 0

    class Config:
        from_attributes = True


class ProjectDetailOut(ProjectOut):
    members: List[MemberOut] = []


# ---------- Tasks ----------

class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = None
    priority: TaskPriorityEnum = TaskPriorityEnum.medium
    due_date: Optional[datetime] = None
    assignee_id: Optional[int] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[TaskPriorityEnum] = None
    due_date: Optional[datetime] = None
    assignee_id: Optional[int] = None


class TaskStatusUpdate(BaseModel):
    status: TaskStatusEnum


class TaskOut(BaseModel):
    id: int
    project_id: int
    title: str
    description: Optional[str]
    priority: TaskPriorityEnum
    status: TaskStatusEnum
    due_date: Optional[datetime]
    assignee_id: Optional[int]
    assignee_name: Optional[str] = None
    created_by: int
    created_at: datetime
    updated_at: datetime
    is_overdue: bool = False

    class Config:
        from_attributes = True


# ---------- Dashboard ----------

class DashboardOut(BaseModel):
    total_tasks: int
    todo: int
    in_progress: int
    done: int
    overdue: int
    tasks_per_user: dict
