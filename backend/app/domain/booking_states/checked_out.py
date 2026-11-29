from __future__ import annotations

from datetime import date
from typing import TYPE_CHECKING, ClassVar

from app.domain.booking_states.base import BookingState, CheckResult
from app.domain.value_objects.enums import BookingStatus

if TYPE_CHECKING:
    from app.domain.entities.booking import Booking
    from app.domain.entities.room import Room


class CheckedOutState(BookingState):
    code: ClassVar[BookingStatus] = BookingStatus.CHECKED_OUT
    label: ClassVar[str] = "Check-out"
    final: ClassVar[bool] = True

    def can_cancel(self, booking: Booking, today: date) -> CheckResult:
        return False, "Masa menginap telah selesai"

    def can_confirm(self, booking: Booking, payment_status: str) -> CheckResult:
        return False, "Masa menginap telah selesai"

    def can_check_in(self, booking: Booking, today: date, room: Room) -> CheckResult:
        return False, "Masa menginap telah selesai"

    def can_check_out(self, booking: Booking) -> CheckResult:
        return False, "Tamu sudah melakukan check-out"

    def can_review(self, booking: Booking, has_review: bool) -> CheckResult:
        if has_review:
            return False, "Booking ini sudah memiliki ulasan"
        return True, ""

    def can_receive_payment(self, booking: Booking) -> CheckResult:
        return False, "Masa menginap telah selesai"
