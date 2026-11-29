from __future__ import annotations

from datetime import date
from typing import TYPE_CHECKING, ClassVar

from app.domain.booking_states.base import BookingState, CheckResult
from app.domain.value_objects.enums import BookingStatus, PaymentStatus, RoomStatus

if TYPE_CHECKING:
    from app.domain.entities.booking import Booking
    from app.domain.entities.room import Room


class ConfirmedState(BookingState):
    code: ClassVar[BookingStatus] = BookingStatus.CONFIRMED
    label: ClassVar[str] = "Dikonfirmasi"

    def can_cancel(self, booking: Booking, today: date) -> CheckResult:
        if today >= booking.check_in_date:
            return False, "Pembatalan hanya dapat dilakukan sebelum tanggal check-in"
        return True, ""

    def can_confirm(self, booking: Booking, payment_status: str) -> CheckResult:
        if payment_status != PaymentStatus.VERIFIED.value:
            return False, "Pembayaran belum terverifikasi"
        return False, "Booking sudah dikonfirmasi"

    def can_check_in(self, booking: Booking, today: date, room: Room) -> CheckResult:
        if today < booking.check_in_date:
            return False, "Belum saatnya check-in"
        if room.status != RoomStatus.CLEAN:
            return False, "Kamar belum bersih dan siap digunakan"
        return True, ""

    def can_check_out(self, booking: Booking) -> CheckResult:
        return False, "Tamu belum melakukan check-in"

    def can_review(self, booking: Booking, has_review: bool) -> CheckResult:
        return False, "Ulasan hanya tersedia setelah check-out"

    def can_receive_payment(self, booking: Booking) -> CheckResult:
        return False, "Pembayaran untuk booking ini sudah diverifikasi"
