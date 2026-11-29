from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, Integer, String

from app.database import Base


class StardewInvite(Base):
    """A "yes" from the /stardew page with the chosen play time (Istanbul local time)."""

    __tablename__ = "stardew_invites"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(60), nullable=True)
    play_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    is_seen = Column(Boolean, default=False, nullable=False)
