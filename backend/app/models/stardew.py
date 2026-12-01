from datetime import datetime

from sqlalchemy import Boolean, Column, Date, DateTime, Integer, String, Text

from app.database import Base


class StardewInvite(Base):
    """A "yes" from the /stardew page with the chosen play time (Istanbul local time)."""

    __tablename__ = "stardew_invites"

    id = Column(Integer, primary_key=True, index=True)
    message = Column(Text, nullable=True)
    play_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    is_seen = Column(Boolean, default=False, nullable=False)


class StardewTask(Base):
    """A to-do on the /stardew/program planner, for one calendar day."""

    __tablename__ = "stardew_tasks"

    id = Column(Integer, primary_key=True, index=True)
    day = Column(Date, nullable=False, index=True)
    time = Column(String(5), nullable=True)  # "HH:MM", optional
    text = Column(String(120), nullable=False)
    done = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
