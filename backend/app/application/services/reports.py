"""FR-REPORT-01, FR-USER-01/02: laporan dasar dan pengelolaan pengguna."""

from __future__ import annotations

from collections.abc import Callable
from datetime import timedelta
from decimal import Decimal

from app.core.exceptions import BusinessRuleViolation, NotFoundError
from app.domain.entities.user import Guest, User
from app.domain.ports.services import Clock, UnitOfWork
from app.domain.value_objects.enums import BookingStatus, RoomStatus, UserStatus


class ReportService:
    def __init__(self, uow_factory: Callable[[], UnitOfWork], clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._clock = clock

    def summary(self) -> dict[str, object]:
        with self._uow_factory() as uow:
            counts = uow.bookings.count_by_status()
            payment_count, payment_total = uow.payments.verified_totals()
            rooms = uow.rooms.count_by_status()
        return {
            "bookings": {
                status.value: counts.get(status.value, 0) for status in BookingStatus
            },
            "payments": {
                "verified_count": payment_count,
                "verified_total": Decimal(str(payment_total)),
            },
            "rooms": {status.value: rooms.get(status.value, 0) for status in RoomStatus},
        }

    def timeseries(self, days: int) -> list[dict[str, object]]:
        """Deret harian: reservasi dibuat dan pembayaran terverifikasi."""
        if days not in (7, 30, 90):
            raise BusinessRuleViolation("Periode grafik hanya boleh 7, 30, atau 90 hari")
        today = self._clock.today()
        start = today - timedelta(days=days - 1)
        end = today + timedelta(days=1)  # batas atas eksklusif, hari ini ikut terhitung
        with self._uow_factory() as uow:
            bookings = uow.bookings.daily_counts(start, end)
            revenue = uow.payments.daily_verified_totals(start, end)
        return [
            {
                "date": start + timedelta(days=offset),
                "bookings": bookings.get(start + timedelta(days=offset), 0),
                "revenue": revenue.get(start + timedelta(days=offset), Decimal("0")),
            }
            for offset in range(days)
        ]

    def room_types(self) -> list[dict[str, object]]:
        """Distribusi reservasi per tipe kamar (nilai = total reservasi)."""
        with self._uow_factory() as uow:
            rows = uow.bookings.room_type_totals()
        return [
            {"room_type": name, "bookings": count, "value": value}
            for name, count, value in rows
        ]


class UserService:
    def __init__(self, uow_factory: Callable[[], UnitOfWork]) -> None:
        self._uow_factory = uow_factory

    def list_guests(self, page: int, page_size: int) -> tuple[list[Guest], int]:
        with self._uow_factory() as uow:
            return uow.users.list_guests(page, page_size)

    def set_status(self, user_id: int, status: UserStatus) -> User:
        with self._uow_factory() as uow:
            user = uow.users.get(user_id)
            if user is None:
                raise NotFoundError("Pengguna tidak ditemukan")
            if not isinstance(user, Guest):
                raise BusinessRuleViolation("Status akun Admin tidak dapat diubah")
            if status == UserStatus.ACTIVE:
                user.activate()
            else:
                user.deactivate()
            return user
