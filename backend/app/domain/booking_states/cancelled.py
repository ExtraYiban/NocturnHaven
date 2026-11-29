from __future__ import annotations

from datetime import date
from typing import TYPE_CHECKING, ClassVar

from app.domain.booking_states.base import BookingState, CheckResult
from app.domain.value_objects.enums import BookingStatus

if TYPE_CHECKING:
    from app.domain.entities.booking import Booking
    from app.domain.entities.room import Room


class CancelledState(BookingState):
    code: ClassVar[BookingStatus] = BookingStatus.CANCELLED
    label: ClassVar[str] = "Dibatalkan"
    final: ClassVar[bool] = True

    def can_cancel(self, booking: Booking, today: date) -> CheckResult:
        return False, "Booking sudah dibatalkan"

    def can_confirm(self, booking: Booking, payment_status: str) -> CheckResult:
        return False, "Booking dibatalkan sehingga tidak dapat diverifikasi"

    def can_check_in(self, booking: Booking, today: date, room: Room) -> CheckResult:
        return False, "Booking dibatalkan"

    def can_check_out(self, booking: Booking) -> CheckResult:
        return False, "Booking dibatalkan"

    def can_review(self, booking: Booking, has_review: bool) -> CheckResult:
        return False, "Booking yang dibatalkan tidak dapat diulas"

    def can_receive_payment(self, booking: Booking) -> CheckResult:
        return False, "Booking dibatalkan"
