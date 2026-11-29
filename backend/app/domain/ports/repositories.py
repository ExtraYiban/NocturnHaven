"""Antarmuka persistensi: kecil dan spesifik (prinsip ISP)."""

from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import Sequence
from datetime import date
from decimal import Decimal
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.domain.entities.booking import Booking
    from app.domain.entities.payment import Payment
    from app.domain.entities.review import Review
    from app.domain.entities.room import Room
    from app.domain.entities.room_type import RoomType
    from app.domain.entities.user import Guest, User
    from app.domain.value_objects.date_range import DateRange
    from app.domain.value_objects.enums import PaymentStatus


class IUserRepository(ABC):
    @abstractmethod
    def add(self, user: User) -> User: ...

    @abstractmethod
    def get(self, user_id: int) -> User | None: ...

    @abstractmethod
    def get_by_email(self, email: str) -> User | None: ...

    @abstractmethod
    def list_guests(self, page: int, page_size: int) -> tuple[list[Guest], int]: ...


class IRoomTypeRepository(ABC):
    @abstractmethod
    def add(self, room_type: RoomType) -> RoomType: ...

    @abstractmethod
    def get(self, room_type_id: int) -> RoomType | None: ...

    @abstractmethod
    def get_by_name(self, name: str) -> RoomType | None: ...

    @abstractmethod
    def list_all(self) -> list[RoomType]: ...

    @abstractmethod
    def has_rooms(self, room_type_id: int) -> bool: ...

    @abstractmethod
    def delete(self, room_type: RoomType) -> None: ...


class IRoomRepository(ABC):
    @abstractmethod
    def add(self, room: Room) -> Room: ...

    @abstractmethod
    def get(self, room_id: int) -> Room | None: ...

    @abstractmethod
    def get_by_number(self, number: str) -> Room | None: ...

    @abstractmethod
    def list_all(self) -> list[Room]: ...

    @abstractmethod
    def list_available(self, date_range: DateRange, guests: int) -> list[Room]: ...

    @abstractmethod
    def lock_by_id(self, room_id: int) -> Room | None: ...

    @abstractmethod
    def has_bookings(self, room_id: int) -> bool: ...

    @abstractmethod
    def count_by_status(self) -> dict[str, int]: ...

    @abstractmethod
    def delete(self, room: Room) -> None: ...


class IBookingReader(ABC):
    @abstractmethod
    def get(self, booking_id: int) -> Booking | None: ...

    @abstractmethod
    def get_with_owner(self, booking_id: int, guest_id: int) -> Booking | None: ...

    @abstractmethod
    def list_for_guest(
        self, guest_id: int, status: str | None, page: int, page_size: int
    ) -> tuple[list[Booking], int]: ...

    @abstractmethod
    def list_all(
        self, status: str | None, search: str | None, page: int, page_size: int
    ) -> tuple[list[Booking], int]: ...

    @abstractmethod
    def has_overlap(self, room_id: int, date_range: DateRange, blocking: tuple[str, ...]) -> bool: ...

    @abstractmethod
    def list_ranges_for_room(
        self, room_id: int, blocking: tuple[str, ...]
    ) -> tuple[DateRange, ...]: ...

    @abstractmethod
    def list_ranges_for_rooms(
        self, room_ids: Sequence[int], blocking: tuple[str, ...]
    ) -> dict[int, tuple[DateRange, ...]]: ...

    @abstractmethod
    def count_by_status(self) -> dict[str, int]: ...

    @abstractmethod
    def list_needing_action(self, today: date) -> list[Booking]: ...

    @abstractmethod
    def daily_counts(self, start: date, end: date) -> dict[date, int]: ...

    @abstractmethod
    def room_type_totals(self) -> list[tuple[str, int, Decimal]]: ...


class IBookingWriter(ABC):
    @abstractmethod
    def add(self, booking: Booking) -> Booking: ...


class IPaymentRepository(ABC):
    @abstractmethod
    def add(self, payment: Payment) -> Payment: ...

    @abstractmethod
    def get(self, payment_id: int) -> Payment | None: ...

    @abstractmethod
    def get_by_booking(self, booking_id: int) -> Payment | None: ...

    @abstractmethod
    def list_queue(
        self, status: PaymentStatus | None, page: int, page_size: int
    ) -> tuple[list[Payment], int]: ...

    @abstractmethod
    def verified_totals(self) -> tuple[int, object]: ...

    @abstractmethod
    def daily_verified_totals(self, start: date, end: date) -> dict[date, Decimal]: ...


class IReviewRepository(ABC):
    @abstractmethod
    def add(self, review: Review) -> Review: ...

    @abstractmethod
    def get_by_booking(self, booking_id: int) -> Review | None: ...
