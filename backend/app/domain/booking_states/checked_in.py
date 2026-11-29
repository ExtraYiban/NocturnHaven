from __future__ import annotations

from datetime import date
from typing import TYPE_CHECKING, ClassVar

from app.domain.booking_states.base import BookingState, CheckResult
from app.domain.value_objects.enums import BookingStatus

if TYPE_CHECKING:
    from app.domain.entities.booking import Booking
    from app.domain.entities.room import Room


class CheckedInState(BookingState):
    code: ClassVar[BookingStatus] = BookingStatus.CHECKED_IN
    label: ClassVar[str] = "Check-in"

    def can_cancel(self, booking: Booking, today: date) -> CheckResult:
        return False, "Booking yang sedang berjalan tidak dapat dibatalkan"

    def can_confirm(self, booking: Booking, payment_status: str) -> CheckResult:
        return False, "Booking sudah dikonfirmasi dan sedang berjalan"

    def can_check_in(self, booking: Booking, today: date, room: Room) -> CheckResult:
        return False, "Tamu sudah melakukan check-in"

    def can_check_out(self, booking: Booking) -> CheckResult:
        return True, ""

    def can_review(self, booking: Booking, has_review: bool) -> CheckResult:
        return False, "Ulasan hanya tersedia setelah check-out"

    def can_receive_payment(self, booking: Booking) -> CheckResult:
        return False, "Pembayaran tidak dapat diubah setelah check-in"
