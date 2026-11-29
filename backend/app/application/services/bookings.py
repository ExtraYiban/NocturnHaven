"""FR-BOOK-01..04, FR-CHECKIN-01, FR-CHECKOUT-01.

Semua operasi ubah-data berada di dalam satu UnitOfWork. Pembuatan Booking
mengunci baris Room dengan SELECT ... FOR UPDATE sebelum pengecekan overlap
untuk mencegah double booking konkuren (D-06).
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import date
from decimal import Decimal

from app.core.exceptions import BusinessRuleViolation, NotFoundError, PermissionDeniedError
from app.domain.entities.booking import Booking
from app.domain.entities.user import User
from app.domain.ports.services import Clock, UnitOfWork
from app.domain.rules.booking_rules import (
    BookingContext,
    BookingValidator,
    CheckOutAfterCheckInRule,
    GuestCapacityRule,
    NoOverlapRule,
    RoomNotInMaintenanceRule,
)
from app.domain.value_objects.date_range import DateRange
from app.domain.value_objects.enums import BookingStatus, Role, RoomStatus
from app.infrastructure.repositories.rooms import BLOCKING_STATUSES


class BookingService:
    def __init__(self, uow_factory: Callable[[], UnitOfWork], clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._clock = clock
        self._validator = BookingValidator(
            [
                CheckOutAfterCheckInRule(),
                GuestCapacityRule(),
                RoomNotInMaintenanceRule(),
                NoOverlapRule(),
            ]
        )

    def create(
        self,
        *,
        guest_id: int,
        room_id: int,
        check_in: date,
        check_out: date,
        guest_count: int,
    ) -> Booking:
        period = DateRange(check_in, check_out)
        if period.check_in < self._clock.today():
            raise BusinessRuleViolation("Tanggal check-in tidak boleh di masa lalu")
        with self._uow_factory() as uow:
            guest = uow.users.get(guest_id)
            if guest is None or guest.role != Role.GUEST:
                raise PermissionDeniedError("Booking hanya dapat dibuat oleh Guest")
            room = uow.rooms.lock_by_id(room_id)
            if room is None:
                raise NotFoundError("Kamar tidak ditemukan")
            ranges = uow.bookings.list_ranges_for_room(room_id, BLOCKING_STATUSES)
            self._validator.validate(
                BookingContext(period, guest_count, room, ranges, self._clock.today())
            )
            total = room.room_type.price.times(period.nights)
            booking = Booking.create(
                guest=guest, room=room, date_range=period, guest_count=guest_count,
                total=total, now=self._clock.now(),
            )
            saved = uow.booking_writer.add(booking)
            # BR-05: Payment UNPAID/UNSET dibuat otomatis dalam UoW yang sama.
            from app.domain.entities.payment import Payment

            uow.payments.add(Payment.create(booking=saved, amount=Decimal(str(total.amount))))
            return saved

    def get_for_guest(self, booking_id: int, guest_id: int) -> Booking:
        with self._uow_factory() as uow:
            booking = uow.bookings.get_with_owner(booking_id, guest_id)
            if booking is None:
                # NFR-SEC-03: booking milik Guest lain harus tampak tidak ada.
                raise NotFoundError("Booking tidak ditemukan")
            return booking

    def get_any(self, booking_id: int) -> Booking:
        with self._uow_factory() as uow:
            booking = uow.bookings.get(booking_id)
            if booking is None:
                raise NotFoundError("Booking tidak ditemukan")
            return booking

    def list_for_guest(
        self, guest_id: int, status: BookingStatus | None, page: int, page_size: int
    ) -> tuple[list[Booking], int]:
        with self._uow_factory() as uow:
            return uow.bookings.list_for_guest(
                guest_id, status.value if status else None, page, page_size
            )

    def list_all(
        self, status: BookingStatus | None, search: str | None, page: int, page_size: int
    ) -> tuple[list[Booking], int]:
        with self._uow_factory() as uow:
            return uow.bookings.list_all(status.value if status else None, search, page, page_size)

    def list_needing_action(self) -> list[Booking]:
        with self._uow_factory() as uow:
            return uow.bookings.list_needing_action(self._clock.today())

    def cancel(self, booking_id: int, guest_id: int) -> Booking:
        with self._uow_factory() as uow:
            booking = uow.bookings.get_with_owner(booking_id, guest_id)
            if booking is None:
                raise NotFoundError("Booking tidak ditemukan")
            booking.cancel(self._clock.now())
            return booking

    def check_in(self, booking_id: int) -> Booking:
        with self._uow_factory() as uow:
            booking = uow.bookings.get(booking_id)
            if booking is None:
                raise NotFoundError("Booking tidak ditemukan")
            room = uow.rooms.get(booking.room_id)
            if room is None:
                raise NotFoundError("Kamar tidak ditemukan")
            booking.check_in(self._clock.now(), room)
            return booking

    def check_out(self, booking_id: int) -> Booking:
        with self._uow_factory() as uow:
            booking = uow.bookings.get(booking_id)
            if booking is None:
                raise NotFoundError("Booking tidak ditemukan")
            room = uow.rooms.get(booking.room_id)
            if room is None:
                raise NotFoundError("Kamar tidak ditemukan")
            booking.check_out(self._clock.now(), room)
            return booking

    def may_cancel(self, booking: Booking, guest_id: int) -> tuple[bool, str]:
        if booking.guest_id != guest_id:
            return False, "Anda bukan pemilik booking ini"
        return booking.may_cancel(self._clock.today())
