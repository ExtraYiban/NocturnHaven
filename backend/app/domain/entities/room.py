"""Unit kamar: state privat dan hanya berubah lewat metode berperilaku."""

from __future__ import annotations

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.exceptions import BusinessRuleViolation
from app.domain.entities.base import Entity
from app.domain.entities.room_type import RoomType
from app.domain.value_objects.enums import RoomStatus


class Room(Entity):
    __tablename__ = "rooms"

    room_type_id: Mapped[int] = mapped_column(ForeignKey("room_types.id"), nullable=False, index=True)
    room_number: Mapped[str] = mapped_column(String(20), nullable=False, unique=True)
    _status: Mapped[str] = mapped_column("status", String(20), nullable=False)

    room_type: Mapped[RoomType] = relationship(lazy="joined")

    @classmethod
    def create(cls, *, room_number: str, room_type: RoomType) -> Room:
        return cls(
            room_number=room_number.strip().upper(),
            room_type=room_type,
            _status=RoomStatus.CLEAN.value,
        )

    @property
    def status(self) -> RoomStatus:
        return RoomStatus(self._status)

    def mark_clean(self) -> None:
        self._status = RoomStatus.CLEAN.value

    def mark_dirty(self) -> None:
        self._status = RoomStatus.DIRTY.value

    def set_maintenance(self) -> None:
        self._status = RoomStatus.MAINTENANCE.value

    def change_status(self, status: RoomStatus) -> None:
        actions = {
            RoomStatus.CLEAN: self.mark_clean,
            RoomStatus.DIRTY: self.mark_dirty,
            RoomStatus.MAINTENANCE: self.set_maintenance,
        }
        try:
            actions[status]()
        except KeyError as exc:
            raise BusinessRuleViolation("Kondisi kamar tidak dikenal") from exc

    def change_room_number(self, room_number: str) -> None:
        self.room_number = room_number.strip().upper()

    def change_type(self, room_type: RoomType) -> None:
        self.room_type = room_type
        self.room_type_id = room_type.id
