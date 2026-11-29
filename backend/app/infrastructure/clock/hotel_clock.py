from __future__ import annotations

from datetime import date, datetime
from zoneinfo import ZoneInfo

from app.domain.ports.services import Clock


class HotelClock(Clock):
    def __init__(self, timezone_name: str) -> None:
        self.zone = ZoneInfo(timezone_name)

    def now(self) -> datetime:
        return datetime.now(self.zone)

    def today(self) -> date:
        return self.now().date()
