"""Booking: pusat transaksi, state machine, dan snapshot total."""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import BigInteger, Date, DateTime, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.exceptions import BusinessRuleViolation
from app.domain.booking_states.base import BookingState
from app.domain.booking_states.cancelled import CancelledState
from app.domain.booking_states.checked_in import CheckedInState
from app.domain.booking_states.checked_out import CheckedOutState
from app.domain.booking_states.confirmed import ConfirmedState
from app.domain.booking_states.registry import state_for
from app.domain.entities.base import Entity
from app.domain.entities.room import Room
from app.domain.entities.user import Guest
from app.domain.value_objects.date_range import DateRange
from app.domain.value_objects.enums import BookingStatus
from app.domain.value_objects.money import Money


class Booking(Entity):
    __tablename__ = "bookings"

    guest_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    room_id: Mapped[int] = mapped_column(ForeignKey("rooms.id"), nullable=False, index=True)
    check_in_date: Mapped[date] = mapped_column(Date, nullable=False)
    check_out_date: Mapped[date] = mapped_column(Date, nullable=False)
    guest_count: Mapped[int] = mapped_column(nullable=False)
    _status: Mapped[str] = mapped_column("status", String(30), nullable=False, index=True)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    # Penambahan aditif yang disetujui (FR-CHECKIN-01 / FR-CHECKOUT-01).
    checked_in_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    checked_out_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    guest: Mapped[Guest] = relationship(back_populates="bookings", lazy="joined")
    room: Mapped[Room] = relationship(lazy="joined")
    payment: Mapped[Payment | None] = relationship(back_populates="booking", uselist=False, lazy="joined")
    review: Mapped[Review | None] = relationship(back_populates="booking", uselist=False, lazy="joined")

    @classmethod
    def create(
        cls,
        *,
        guest: Guest,
        room: Room,
        date_range: DateRange,
        guest_count: int,
        total: Money,
        now: datetime,
    ) -> Booking:
        return cls(
            guest=guest,
            room=room,
            guest_id=guest.id,
            room_id=room.id,
            check_in_date=date_range.check_in,
            check_out_date=date_range.check_out,
            guest_count=guest_count,
            _status=BookingStatus.PENDING_PAYMENT.value,
            total_amount=total.amount,
            created_at=now,
            payment=None,
            review=None,
        )

    @property
    def status(self) -> BookingStatus:
        return BookingStatus(self._status)

    @property
    def state(self) -> BookingState:
        return state_for(self.status)

    @property
    def date_range(self) -> DateRange:
        return DateRange(self.check_in_date, self.check_out_date)

    @property
    def total(self) -> Money:
        return Money(self.total_amount)

    @property
    def status_label(self) -> str:
        return self.state.label

    def confirm(self, payment_status: str) -> None:
        ok, reason = self.state.can_confirm(self, payment_status)
        if not ok:
            raise BusinessRuleViolation(reason)
        self._status = ConfirmedState.code.value

    def check_in(self, now: datetime, room: Room) -> None:
        ok, reason = self.state.can_check_in(self, now.date(), room)
        if not ok:
            raise BusinessRuleViolation(reason)
        self._status = CheckedInState.code.value
        self.checked_in_at = now

    def check_out(self, now: datetime, room: Room) -> None:
        ok, reason = self.state.can_check_out(self)
        if not ok:
            raise BusinessRuleViolation(reason)
        self._status = CheckedOutState.code.value
        self.checked_out_at = now
        room.mark_dirty()

    def cancel(self, now: datetime) -> None:
        ok, reason = self.state.can_cancel(self, now.date())
        if not ok:
            raise BusinessRuleViolation(reason)
        self._status = CancelledState.code.value

    def may_cancel(self, today: date) -> tuple[bool, str]:
        return self.state.can_cancel(self, today)

    def may_check_in(self, today: date, room: Room) -> tuple[bool, str]:
        return self.state.can_check_in(self, today, room)

    def may_check_out(self) -> tuple[bool, str]:
        return self.state.can_check_out(self)

    def may_review(self, has_review: bool) -> tuple[bool, str]:
        return self.state.can_review(self, has_review)

    def may_receive_payment(self) -> tuple[bool, str]:
        return self.state.can_receive_payment(self)


from app.domain.entities.payment import Payment  # noqa: E402  (relasi bidirectional)
from app.domain.entities.review import Review  # noqa: E402
