"""BR-01..BR-04 sebagai objek yang bisa disuntik dan saling menggantikan."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import date
from typing import ClassVar, Sequence

from app.core.exceptions import BusinessRuleViolation
from app.domain.entities.room import Room
from app.domain.value_objects.date_range import DateRange
from app.domain.value_objects.enums import RoomStatus


@dataclass(frozen=True, slots=True)
class BookingContext:
    date_range: DateRange
    guest_count: int
    room: Room
    existing_ranges: tuple[DateRange, ...]
    today: date


class BookingRule(ABC):
    code: ClassVar[str]
    message: ClassVar[str]

    @abstractmethod
    def check(self, ctx: BookingContext) -> None:
        """Lempar BusinessRuleViolation bila aturan dilanggar."""


class CheckOutAfterCheckInRule(BookingRule):
    """BR-01: check-out harus setelah check-in."""

    code: ClassVar[str] = "BR-01"
    message: ClassVar[str] = "Tanggal check-out harus lebih besar daripada tanggal check-in"

    def check(self, ctx: BookingContext) -> None:
        # DateRange yang valid sudah menjamin BR-01; pemeriksaan ulang menjaga
        # aturan tetap dapat dijalankan independently dari konstruksi VO.
        if ctx.date_range.nights < 1:
            raise BusinessRuleViolation(self.message)


class GuestCapacityRule(BookingRule):
    """BR-02: jumlah tamu tidak boleh melebihi kapasitas Room Type."""

    code: ClassVar[str] = "BR-02"
    message: ClassVar[str] = "Jumlah tamu melebihi kapasitas tipe kamar"

    def check(self, ctx: BookingContext) -> None:
        if ctx.guest_count < 1 or ctx.guest_count > ctx.room.room_type.capacity:
            raise BusinessRuleViolation(self.message)


class RoomNotInMaintenanceRule(BookingRule):
    """BR-03: kamar MAINTENANCE tidak dapat dipesan."""

    code: ClassVar[str] = "BR-03"
    message: ClassVar[str] = "Kamar sedang dalam perawatan dan tidak dapat dipesan"

    def check(self, ctx: BookingContext) -> None:
        if ctx.room.status == RoomStatus.MAINTENANCE:
            raise BusinessRuleViolation(self.message)


class NoOverlapRule(BookingRule):
    """BR-04: interval [in, out) tidak boleh bertabrakan."""

    code: ClassVar[str] = "BR-04"
    message: ClassVar[str] = "Kamar sudah dipesan pada tanggal tersebut"

    def check(self, ctx: BookingContext) -> None:
        if any(ctx.date_range.overlaps(existing) for existing in ctx.existing_ranges):
            raise BusinessRuleViolation(self.message)


class BookingValidator:
    """Open/Closed: aturan baru ditambahkan lewat daftar, bukan lewat `if` baru."""

    def __init__(self, rules: Sequence[BookingRule]) -> None:
        self._rules = tuple(rules)

    def validate(self, ctx: BookingContext) -> None:
        for rule in self._rules:
            rule.check(ctx)
