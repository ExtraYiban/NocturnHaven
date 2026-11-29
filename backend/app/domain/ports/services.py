"""Ports untuk layanan teknis (hash, token, file, waktu, transaksi)."""

from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import date, datetime
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.domain.entities.payment import Payment
    from app.domain.entities.user import User
    from app.domain.ports.repositories import (
        IBookingReader,
        IBookingWriter,
        IPaymentRepository,
        IReviewRepository,
        IRoomRepository,
        IRoomTypeRepository,
        IUserRepository,
    )
    from app.domain.value_objects.enums import VerificationDecision


class PasswordHasher(ABC):
    @abstractmethod
    def hash(self, plain: str) -> str: ...

    @abstractmethod
    def verify(self, plain: str, hashed: str) -> bool: ...


class TokenService(ABC):
    @abstractmethod
    def encode(self, user: User) -> str: ...

    @abstractmethod
    def decode(self, token: str) -> int | None: ...


class FileStorage(ABC):
    @abstractmethod
    def save(self, content: bytes, extension: str) -> str: ...

    @abstractmethod
    def read(self, stored_name: str) -> bytes: ...


class Clock(ABC):
    @abstractmethod
    def now(self) -> datetime: ...

    @abstractmethod
    def today(self) -> date: ...


class PaymentVerifier(ABC):
    @abstractmethod
    def verify(
        self,
        payment_id: int,
        admin: User,
        decision: VerificationDecision,
        reason: str | None = None,
    ) -> Payment: ...


class UnitOfWork(ABC):
    @abstractmethod
    def __enter__(self) -> UnitOfWork: ...

    @abstractmethod
    def __exit__(self, exc_type: object, exc: object, tb: object) -> None: ...

    @abstractmethod
    def commit(self) -> None: ...

    @abstractmethod
    def rollback(self) -> None: ...

    @property
    @abstractmethod
    def users(self) -> IUserRepository: ...

    @property
    @abstractmethod
    def room_types(self) -> IRoomTypeRepository: ...

    @property
    @abstractmethod
    def rooms(self) -> IRoomRepository: ...

    @property
    @abstractmethod
    def bookings(self) -> IBookingReader: ...

    @property
    @abstractmethod
    def booking_writer(self) -> IBookingWriter: ...

    @property
    @abstractmethod
    def payments(self) -> IPaymentRepository: ...

    @property
    @abstractmethod
    def reviews(self) -> IReviewRepository: ...
