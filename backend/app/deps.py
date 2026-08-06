from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from .database import get_db
from .auth import decode_access_token
from . import models

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> models.User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    user_id = decode_access_token(token)
    if user_id is None:
        raise credentials_exception
    user = db.query(models.User).filter(models.User.id == int(user_id)).first()
    if user is None:
        raise credentials_exception
    return user


def get_project_membership(db: Session, project_id: int, user_id: int):
    return (
        db.query(models.ProjectMember)
        .filter(
            models.ProjectMember.project_id == project_id,
            models.ProjectMember.user_id == user_id,
        )
        .first()
    )


def require_project_member(project_id: int, db: Session, user: models.User) -> models.ProjectMember:
    membership = get_project_membership(db, project_id, user.id)
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this project")
    return membership


def require_project_admin(project_id: int, db: Session, user: models.User) -> models.ProjectMember:
    membership = require_project_member(project_id, db, user)
    if membership.role != models.RoleEnum.admin:
        raise HTTPException(status_code=403, detail="Admin privileges required for this action")
    return membership
