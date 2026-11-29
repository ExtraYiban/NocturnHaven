from __future__ import annotations

from sqlalchemy import func, not_, select
from sqlalchemy.orm import lazyload

from app.domain.entities.booking import Booking
from app.domain.entities.room import Room
from app.domain.entities.room_type import RoomType
from app.domain.ports.repositories import IRoomRepository
from app.domain.value_objects.date_range import DateRange
from app.domain.value_objects.enums import BookingStatus, RoomStatus
from app.infrastructure.repositories.base import SqlAlchemyRepository

BLOCKING_STATUSES = (
    BookingStatus.PENDING_PAYMENT.value,
    BookingStatus.CONFIRMED.value,
    BookingStatus.CHECKED_IN.value,
)


class SqlAlchemyRoomRepository(SqlAlchemyRepository[Room], IRoomRepository):
    model = Room

    def add(self, room: Room) -> Room:
        return super().add(room)

    def get(self, room_id: int) -> Room | None:
        return super().get(room_id)

    def get_by_number(self, number: str) -> Room | None:
        return self.session.scalar(
            select(Room).where(func.upper(Room.room_number) == number.strip().upper())
        )

    def list_all(self) -> list[Room]:
        return list(self.session.scalars(select(Room).order_by(Room.room_number)).all())

    def list_available(self, date_range: DateRange, guests: int) -> list[Room]:
        """Satu query NOT EXISTS + indeks (NFR-PERF-01)."""
        conflict = select(Booking.id).where(
            Booking.room_id == Room.id,
            Booking._status.in_(BLOCKING_STATUSES),
            Booking.check_in_date < date_range.check_out,
            Booking.check_out_date > date_range.check_in,
        )
        statement = (
            select(Room)
            .join(RoomType, Room.room_type_id == RoomType.id)
            .where(
                Room._status != RoomStatus.MAINTENANCE.value,
                RoomType.capacity >= guests,
                not_(conflict.exists()),
            )
            .order_by(RoomType.id, Room.room_number)
        )
        return list(self.session.scalars(statement).all())

    def lock_by_id(self, room_id: int) -> Room | None:
        return self.session.scalars(
            select(Room)
            .options(lazyload(Room.room_type))
            .where(Room.id == room_id)
            .with_for_update()
        ).one_or_none()

    def has_bookings(self, room_id: int) -> bool:
        return (
            self.session.scalar(
                select(Booking.id).where(Booking.room_id == room_id).limit(1)
            )
            is not None
        )

    def count_by_status(self) -> dict[str, int]:
        rows = self.session.execute(
            select(Room._status, func.count(Room.id)).group_by(Room._status)
        ).all()
        return {str(status): count for status, count in rows}

    def delete(self, room: Room) -> None:
        self.session.delete(room)
