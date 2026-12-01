"""Planner to-dos for /stardew/program.

The page is behind the frontend's Stardew password, so these endpoints are not called by the
browser: the Next.js server calls them after checking the visitor's cookie, and forwards the
same access token (a hash of STARDEW_PASSWORD) in the X-Stardew-Access header.
"""

import hashlib
import hmac
import os
from datetime import date, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models.stardew import StardewTask
from app.models.user import User
from app.schemas.stardew import StardewTaskCreate, StardewTaskOut, StardewTaskUpdate

_MAX_RANGE_DAYS = 62
_MAX_TASKS_PER_DAY = 100


def require_stardew_access(x_stardew_access: Optional[str] = Header(default=None)) -> None:
    password = os.getenv("STARDEW_PASSWORD")
    if not password:
        raise HTTPException(status_code=503, detail="Planner is not configured")
    expected = hashlib.sha256(f"stardew:{password}".encode()).hexdigest()
    if not x_stardew_access or not hmac.compare_digest(x_stardew_access, expected):
        raise HTTPException(status_code=401, detail="Invalid Stardew access")


router = APIRouter(prefix="/stardew/tasks", tags=["stardew"], dependencies=[Depends(require_stardew_access)])


def _check_range(start: date, end: date) -> None:
    if end < start or end - start > timedelta(days=_MAX_RANGE_DAYS):
        raise HTTPException(status_code=400, detail="Geçersiz tarih aralığı")


def _get(db: Session, task_id: int) -> StardewTask:
    task = db.get(StardewTask, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Görev bulunamadı")
    return task


@router.get("/", response_model=List[StardewTaskOut])
def list_tasks(
    start: date = Query(...),
    end: date = Query(...),
    db: Session = Depends(get_db),
):
    """Tasks from `start` to `end`, both inclusive."""
    _check_range(start, end)
    return (
        db.query(StardewTask)
        .filter(StardewTask.day >= start, StardewTask.day <= end)
        .order_by(StardewTask.day, StardewTask.id)
        .all()
    )


@router.post("/", response_model=StardewTaskOut)
def create_task(data: StardewTaskCreate, db: Session = Depends(get_db)):
    text = data.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Boş görev eklenemez")
    if db.query(StardewTask).filter(StardewTask.day == data.day).count() >= _MAX_TASKS_PER_DAY:
        raise HTTPException(status_code=400, detail="Bu güne çok fazla görev eklendi")
    task = StardewTask(day=data.day, time=data.time or None, text=text)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.patch("/{task_id}", response_model=StardewTaskOut)
def update_task(task_id: int, data: StardewTaskUpdate, db: Session = Depends(get_db)):
    task = _get(db, task_id)
    if data.done is not None:
        task.done = data.done
    if data.text is not None:
        text = data.text.strip()
        if not text:
            raise HTTPException(status_code=400, detail="Boş görev olamaz")
        task.text = text
    if "time" in data.model_fields_set:
        task.time = data.time or None
    db.commit()
    db.refresh(task)
    return task


@router.delete("/done")
def delete_done_tasks(
    start: date = Query(...),
    end: date = Query(...),
    db: Session = Depends(get_db),
):
    """Clear the completed tasks of a day or week. Unfinished tasks can only be deleted one by one."""
    _check_range(start, end)
    deleted = (
        db.query(StardewTask)
        .filter(StardewTask.day >= start, StardewTask.day <= end, StardewTask.done.is_(True))
        .delete(synchronize_session=False)
    )
    db.commit()
    return {"deleted": deleted}


@router.delete("/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db)):
    task = _get(db, task_id)
    db.delete(task)
    db.commit()
    return {"deleted": task_id}


# ── admin panel: same table, behind the site's admin login instead of the Stardew password ──


def _require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can manage planner tasks")
    return current_user


admin_router = APIRouter(prefix="/stardew/admin/tasks", tags=["stardew"], dependencies=[Depends(_require_admin)])


@admin_router.get("/", response_model=List[StardewTaskOut])
def admin_list_tasks(db: Session = Depends(get_db)):
    return db.query(StardewTask).order_by(StardewTask.day.desc(), StardewTask.id).limit(1000).all()


@admin_router.delete("/{task_id}")
def admin_delete_task(task_id: int, db: Session = Depends(get_db)):
    task = _get(db, task_id)
    db.delete(task)
    db.commit()
    return {"deleted": task_id}


@admin_router.delete("/")
def admin_delete_tasks(only_done: bool = Query(False), db: Session = Depends(get_db)):
    """Delete every planner task, or only the completed ones."""
    query = db.query(StardewTask)
    if only_done:
        query = query.filter(StardewTask.done.is_(True))
    deleted = query.delete(synchronize_session=False)
    db.commit()
    return {"deleted": deleted}
