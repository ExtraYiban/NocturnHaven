"""State pattern untuk Booking: tanpa rantai `if status == ...` di service/entitas."""

from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import date
from typing import TYPE_CHECKING, ClassVar

from app.domain.value_objects.enums import BookingStatus

if TYPE_CHECKING:
    from app.domain.entities.booking import Booking
    from app.domain.entities.room import Room


CheckResult = tuple[bool, str]


class BookingState(ABC):
    code: ClassVar[BookingStatus]
    label: ClassVar[str]

    @staticmethod
    def can_cancel_before_check_in(booking: Booking, today: date) -> CheckResult:
        """BR-12: pembatalan Guest paling lambat H-1 sebelum tanggal check-in."""
        if today >= booking.check_in_date:
            return False, "Pembatalan hanya dapat dilakukan sebelum tanggal check-in"
        return True, ""

    @abstractmethod
    def can_cancel(self, booking: Booking, today: date) -> CheckResult:
        """Guest pemilik ingin membatalkan."""

    @abstractmethod
    def can_confirm(self, booking: Booking, payment_status: str) -> CheckResult:
        """Sistem mengonfirmasi setelah pembayaran terverifikasi."""

    @abstractmethod
    def can_check_in(self, booking: Booking, today: date, room: Room) -> CheckResult:
        """Admin mencatat kedatangan."""

    @abstractmethod
    def can_check_out(self, booking: Booking) -> CheckResult:
        """Admin mencatat akhir menginap."""

    @abstractmethod
    def can_review(self, booking: Booking, has_review: bool) -> CheckResult:
        """Guest memberi ulasan."""

    @abstractmethod
    def can_receive_payment(self, booking: Booking) -> CheckResult:
        """Guest mengirim/mengirim ulang bukti pembayaran."""
