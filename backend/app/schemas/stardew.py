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


_TIME = r"^([01]\d|2[0-3]):[0-5]\d$"


class StardewTaskCreate(BaseModel):
    day: date
    time: Optional[str] = Field(default=None, pattern=_TIME)
    text: str = Field(min_length=1, max_length=120)


class StardewTaskUpdate(BaseModel):
    done: Optional[bool] = None
    time: Optional[str] = Field(default=None, pattern=_TIME)
    text: Optional[str] = Field(default=None, min_length=1, max_length=120)


class StardewTaskOut(BaseModel):
    id: int
    day: date
    time: Optional[str]
    text: str
    done: bool
    created_at: datetime

    class Config:
        from_attributes = True
