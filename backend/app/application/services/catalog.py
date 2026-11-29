"""FR-ROOMTYPE-01/02, FR-ROOM-01/02, FR-ROOM-02: katalog dan ketersediaan."""

from __future__ import annotations

from collections.abc import Callable
from decimal import Decimal

from app.core.exceptions import BusinessRuleViolation, ConflictError, NotFoundError, ValidationError
from app.domain.entities.room import Room
from app.domain.entities.room_type import RoomType
from app.domain.ports.services import Clock, UnitOfWork
from app.domain.rules.booking_rules import (
    BookingContext,
    BookingValidator,
    GuestCapacityRule,
    NoOverlapRule,
    RoomNotInMaintenanceRule,
)
from app.domain.value_objects.date_range import DateRange
from app.domain.value_objects.enums import BLOCKING_BOOKING_STATUSES, RoomStatus
from app.domain.value_objects.money import Money


class CatalogService:
    def __init__(self, uow_factory: Callable[[], UnitOfWork], clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._clock = clock
        self._availability_validator = BookingValidator(
            [GuestCapacityRule(), RoomNotInMaintenanceRule(), NoOverlapRule()]
        )

    # -- Room Type ---------------------------------------------------------
    def list_room_types(self) -> list[RoomType]:
        with self._uow_factory() as uow:
            return uow.room_types.list_all()

    def create_room_type(
        self, *, name: str, description: str | None, capacity: int, price_per_night: Decimal
    ) -> RoomType:
        if capacity < 1:
            raise ValidationError(
                "Kapasitas minimal satu tamu",
                fields=[{"field": "capacity", "message": "Kapasitas minimal 1"}],
            )
        if price_per_night <= 0:
            raise ValidationError(
                "Harga per malam harus lebih dari nol",
                fields=[{"field": "price_per_night", "message": "Harga harus positif"}],
            )
        with self._uow_factory() as uow:
            if uow.room_types.get_by_name(name) is not None:
                raise ConflictError("Nama tipe kamar sudah digunakan")
            room_type = RoomType.create(
                name=name,
                description=description,
                capacity=capacity,
                price_per_night=Money(price_per_night),
            )
            return uow.room_types.add(room_type)

    def update_room_type(
        self, room_type_id: int, *, name: str, description: str | None,
        capacity: int, price_per_night: Decimal,
    ) -> RoomType:
        if capacity < 1:
            raise ValidationError(
                "Kapasitas minimal satu tamu",
                fields=[{"field": "capacity", "message": "Kapasitas minimal 1"}],
            )
        if price_per_night <= 0:
            raise ValidationError(
                "Harga per malam harus lebih dari nol",
                fields=[{"field": "price_per_night", "message": "Harga harus positif"}],
            )
        with self._uow_factory() as uow:
            room_type = uow.room_types.get(room_type_id)
            if room_type is None:
                raise NotFoundError("Tipe kamar tidak ditemukan")
            duplicate = uow.room_types.get_by_name(name)
            if duplicate is not None and duplicate.id != room_type_id:
                raise ConflictError("Nama tipe kamar sudah digunakan")
            room_type.update(
                name=name, description=description, capacity=capacity,
                price_per_night=Money(price_per_night),
            )
            return room_type

    def delete_room_type(self, room_type_id: int) -> None:
        with self._uow_factory() as uow:
            room_type = uow.room_types.get(room_type_id)
            if room_type is None:
                raise NotFoundError("Tipe kamar tidak ditemukan")
            if uow.room_types.has_rooms(room_type_id):
                raise ConflictError(
                    "Tipe kamar tidak dapat dihapus karena masih memiliki kamar. "
                    "Hapus atau pindahkan kamar terlebih dahulu."
                )
            uow.room_types.delete(room_type)

    # -- Room --------------------------------------------------------------
    def list_rooms(self) -> list[Room]:
        with self._uow_factory() as uow:
            return uow.rooms.list_all()

    def create_room(
        self, *, room_number: str, room_type_id: int, status: RoomStatus = RoomStatus.CLEAN,
    ) -> Room:
        number = room_number.strip().upper()
        if not number:
            raise ValidationError(
                "Nomor kamar wajib diisi",
                fields=[{"field": "room_number", "message": "Nomor kamar wajib diisi"}],
            )
        with self._uow_factory() as uow:
            if uow.rooms.get_by_number(number) is not None:
                raise ConflictError("Nomor kamar sudah digunakan")
            room_type = uow.room_types.get(room_type_id)
            if room_type is None:
                raise NotFoundError("Tipe kamar tidak ditemukan")
            room = Room.create(room_number=number, room_type=room_type)
            room.change_status(status)
            return uow.rooms.add(room)

    def update_room(
        self, room_id: int, *, room_number: str, room_type_id: int, status: RoomStatus,
    ) -> Room:
        number = room_number.strip().upper()
        if not number:
            raise ValidationError(
                "Nomor kamar wajib diisi",
                fields=[{"field": "room_number", "message": "Nomor kamar wajib diisi"}],
            )
        with self._uow_factory() as uow:
            room = uow.rooms.get(room_id)
            if room is None:
                raise NotFoundError("Kamar tidak ditemukan")
            duplicate = uow.rooms.get_by_number(number)
            if duplicate is not None and duplicate.id != room_id:
                raise ConflictError("Nomor kamar sudah digunakan")
            room_type = uow.room_types.get(room_type_id)
            if room_type is None:
                raise NotFoundError("Tipe kamar tidak ditemukan")
            room.change_room_number(number)
            room.change_type(room_type)
            room.change_status(status)
            return room

    def delete_room(self, room_id: int) -> None:
        with self._uow_factory() as uow:
            room = uow.rooms.get(room_id)
            if room is None:
                raise NotFoundError("Kamar tidak ditemukan")
            if uow.rooms.has_bookings(room_id):
                raise ConflictError(
                    "Kamar tidak dapat dihapus karena memiliki riwayat booking"
                )
            uow.rooms.delete(room)

    # -- Availability ------------------------------------------------------
    def availability(self, *, check_in, check_out, guests: int) -> list[Room]:
        period = DateRange(check_in, check_out)
        if guests < 1:
            raise ValidationError(
                "Jumlah tamu minimal satu",
                fields=[{"field": "guests", "message": "Minimal satu tamu"}],
            )
        if period.check_in < self._clock.today():
            raise ValidationError(
                "Tanggal check-in tidak boleh di masa lalu",
                fields=[{"field": "check_in", "message": "Pilih tanggal hari ini atau setelahnya"}],
            )
        with self._uow_factory() as uow:
            rooms = uow.rooms.list_available(period, guests)
            ranges_by_room = uow.bookings.list_ranges_for_rooms(
                [room.id for room in rooms], BLOCKING_BOOKING_STATUSES
            )
            result: list[Room] = []
            for room in rooms:
                ranges = ranges_by_room.get(room.id, ())
                ctx = BookingContext(period, guests, room, ranges, self._clock.today())
                try:
                    self._availability_validator.validate(ctx)
                except BusinessRuleViolation:
                    continue
                result.append(room)
            return result
