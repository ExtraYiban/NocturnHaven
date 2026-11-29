from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence
from datetime import date
from decimal import Decimal

from sqlalchemy import func, or_, select

from app.domain.entities.booking import Booking
from app.domain.entities.payment import Payment
from app.domain.entities.room import Room
from app.domain.entities.room_type import RoomType
from app.domain.entities.user import Guest
from app.domain.ports.repositories import IBookingReader, IBookingWriter
from app.domain.value_objects.date_range import DateRange
from app.domain.value_objects.enums import (
    BLOCKING_BOOKING_STATUSES as BLOCKING_STATUSES,
    BookingStatus,
    PaymentStatus,
)
from app.infrastructure.repositories.base import SqlAlchemyRepository


class SqlAlchemyBookingRepository(SqlAlchemyRepository[Booking], IBookingReader, IBookingWriter):
    model = Booking

    def add(self, booking: Booking) -> Booking:
        return super().add(booking)

    def get(self, booking_id: int) -> Booking | None:
        return super().get(booking_id)

    def get_with_owner(self, booking_id: int, guest_id: int) -> Booking | None:
        return self.session.scalar(
            select(Booking).where(Booking.id == booking_id, Booking.guest_id == guest_id)
        )

    def list_for_guest(
        self, guest_id: int, status: str | None, page: int, page_size: int
    ) -> tuple[list[Booking], int]:
        conditions = [Booking.guest_id == guest_id]
        if status:
            conditions.append(Booking._status == status)
        total = self.session.scalar(
            select(func.count()).select_from(Booking).where(*conditions)
        ) or 0
        rows = self.session.scalars(
            select(Booking)
            .where(*conditions)
            .order_by(Booking.created_at.desc(), Booking.id.desc())
            .limit(page_size)
            .offset((page - 1) * page_size)
        ).all()
        return list(rows), total

    def list_all(
        self, status: str | None, search: str | None, page: int, page_size: int
    ) -> tuple[list[Booking], int]:
        conditions = []
        if status:
            conditions.append(Booking._status == status)
        if search:
            pattern = f"%{search.strip()}%"
            conditions.append(
                or_(
                    Room.room_number.ilike(pattern),
                    Guest.name.ilike(pattern),
                    Guest.email.ilike(pattern),
                )
            )
        statement = (
            select(Booking)
            .join(Guest, Booking.guest_id == Guest.id)
            .join(Room, Booking.room_id == Room.id)
        )
        count_statement = (
            select(func.count())
            .select_from(Booking)
            .join(Guest, Booking.guest_id == Guest.id)
            .join(Room, Booking.room_id == Room.id)
        )
        if conditions:
            statement = statement.where(*conditions)
            count_statement = count_statement.where(*conditions)
        total = self.session.scalar(count_statement) or 0
        rows = self.session.scalars(
            statement.order_by(Booking.created_at.desc(), Booking.id.desc())
            .limit(page_size)
            .offset((page - 1) * page_size)
        ).all()
        return list(rows), total

    def has_overlap(self, room_id: int, date_range: DateRange, blocking: tuple[str, ...]) -> bool:
        return (
            self.session.scalar(
                select(Booking.id)
                .where(
                    Booking.room_id == room_id,
                    Booking._status.in_(blocking or BLOCKING_STATUSES),
                    Booking.check_in_date < date_range.check_out,
                    Booking.check_out_date > date_range.check_in,
                )
                .limit(1)
            )
            is not None
        )

    def list_ranges_for_room(
        self, room_id: int, blocking: tuple[str, ...]
    ) -> tuple[DateRange, ...]:
        rows = self.session.execute(
            select(Booking.check_in_date, Booking.check_out_date).where(
                Booking.room_id == room_id,
                Booking._status.in_(blocking or BLOCKING_STATUSES),
            )
        ).all()
        return tuple(DateRange(start, end) for start, end in rows)

    def list_ranges_for_rooms(
        self, room_ids: Sequence[int], blocking: tuple[str, ...]
    ) -> dict[int, tuple[DateRange, ...]]:
        if not room_ids:
            return {}
        rows = self.session.execute(
            select(Booking.room_id, Booking.check_in_date, Booking.check_out_date).where(
                Booking.room_id.in_(room_ids),
                Booking._status.in_(blocking or BLOCKING_STATUSES),
            )
        ).all()
        grouped: dict[int, list[DateRange]] = defaultdict(list)
        for room_id, start, end in rows:
            grouped[room_id].append(DateRange(start, end))
        return {room_id: tuple(ranges) for room_id, ranges in grouped.items()}

    def count_by_status(self) -> dict[str, int]:
        rows = self.session.execute(
            select(Booking._status, func.count(Booking.id)).group_by(Booking._status)
        ).all()
        return {str(status): count for status, count in rows}

    def list_needing_action(self, today: date) -> list[Booking]:
        """Antrean: pembayaran perlu verifikasi, check-in hari ini/lewat, dan sedang menginap."""
        statement = (
            select(Booking)
            .join(Payment, Payment.booking_id == Booking.id)
            .where(
                or_(
                    (Booking._status == BookingStatus.PENDING_PAYMENT.value)
                    & (Payment._status == PaymentStatus.PENDING_VERIFICATION.value),
                    (Booking._status == BookingStatus.CONFIRMED.value)
                    & (Booking.check_in_date <= today),
                    Booking._status == BookingStatus.CHECKED_IN.value,
                )
            )
            .order_by(Booking.created_at.asc())
            .limit(12)
        )
        return list(self.session.scalars(statement).all())

    def daily_counts(self, start: date, end: date) -> dict[date, int]:
        rows = self.session.execute(
            select(func.date(Booking.created_at), func.count(Booking.id))
            .where(
                func.date(Booking.created_at) >= start,
                func.date(Booking.created_at) < end,
                Booking._status != BookingStatus.CANCELLED.value,
            )
            .group_by(func.date(Booking.created_at))
        ).all()
        return {day: int(count) for day, count in rows}

    def room_type_totals(self) -> list[tuple[str, int, Decimal]]:
        rows = self.session.execute(
            select(
                RoomType.name,
                func.count(Booking.id),
                func.coalesce(func.sum(Booking.total_amount), 0),
            )
            .join(Room, Booking.room_id == Room.id)
            .join(RoomType, Room.room_type_id == RoomType.id)
            .where(Booking._status != BookingStatus.CANCELLED.value)
            .group_by(RoomType.name)
            .order_by(func.count(Booking.id).desc(), RoomType.name)
        ).all()
        return [(str(name), int(count), Decimal(str(total))) for name, count, total in rows]
