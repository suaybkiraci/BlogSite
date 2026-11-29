import time as _time
from collections import defaultdict, deque
from datetime import datetime, timedelta
from typing import List

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models.stardew import StardewInvite
from app.models.user import User
from app.notify import send_notification
from app.schemas.stardew import StardewInviteCreate, StardewInviteOut

router = APIRouter(prefix="/stardew", tags=["stardew"])

# Public endpoint that sends e-mail: allow a handful of submissions per IP per hour
_RATE_LIMIT = 5
_RATE_WINDOW = 3600
_recent: dict[str, deque] = defaultdict(deque)

_MONTHS_TR = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
]


def _check_rate_limit(ip: str) -> None:
    now = _time.monotonic()
    hits = _recent[ip]
    while hits and now - hits[0] > _RATE_WINDOW:
        hits.popleft()
    if len(hits) >= _RATE_LIMIT:
        raise HTTPException(status_code=429, detail="Çok fazla deneme, biraz sonra tekrar dene.")
    hits.append(now)


def _require_admin(user: User) -> None:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can view invites")


def _format_tr(dt: datetime) -> str:
    return f"{dt.day} {_MONTHS_TR[dt.month - 1]} {dt.year}, {dt:%H:%M}"


@router.post("/", response_model=StardewInviteOut)
def create_invite(
    data: StardewInviteCreate,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
):
    play_at = datetime.combine(data.play_date, data.play_time).replace(second=0, microsecond=0)
    # Times are Istanbul local; allow a little slack for "today, in an hour" picks across time zones
    now = datetime.utcnow() + timedelta(hours=3)
    if play_at < now - timedelta(hours=1):
        raise HTTPException(status_code=400, detail="Geçmiş bir zaman seçilemez.")
    if play_at > now + timedelta(days=365):
        raise HTTPException(status_code=400, detail="En fazla bir yıl sonrası seçilebilir.")

    _check_rate_limit(request.client.host if request.client else "unknown")

    name = (data.name or "").strip() or None
    invite = StardewInvite(name=name, play_at=play_at)
    db.add(invite)
    db.commit()
    db.refresh(invite)

    who = name or "Biri"
    background.add_task(
        send_notification,
        f"Stardew daveti kabul edildi: {_format_tr(play_at)}",
        f"{who} Stardew Valley davetini kabul etti!\n\n"
        f"Zaman: {_format_tr(play_at)} (İstanbul saati)\n"
        f"İsim: {name or '-'}\n\n"
        f"Admin panelinden görebilirsin: /admin",
    )
    return invite


@router.get("/", response_model=List[StardewInviteOut])
def list_invites(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    _require_admin(current_user)
    return db.query(StardewInvite).order_by(StardewInvite.created_at.desc()).all()


@router.put("/{invite_id}/seen", response_model=StardewInviteOut)
def mark_seen(invite_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    _require_admin(current_user)
    invite = db.get(StardewInvite, invite_id)
    if not invite:
        raise HTTPException(status_code=404, detail="Invite not found")
    invite.is_seen = True
    db.commit()
    db.refresh(invite)
    return invite


@router.delete("/{invite_id}")
def delete_invite(invite_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    _require_admin(current_user)
    invite = db.get(StardewInvite, invite_id)
    if not invite:
        raise HTTPException(status_code=404, detail="Invite not found")
    db.delete(invite)
    db.commit()
    return {"deleted": invite_id}
