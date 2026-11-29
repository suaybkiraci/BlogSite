from datetime import date, datetime, time
from typing import Optional

from pydantic import BaseModel, Field


class StardewInviteCreate(BaseModel):
    message: Optional[str] = Field(default=None, max_length=500)
    play_date: date
    play_time: time


class StardewInviteOut(BaseModel):
    id: int
    message: Optional[str]
    play_at: datetime
    created_at: datetime
    is_seen: bool

    class Config:
        from_attributes = True
