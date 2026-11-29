"""Satu-satunya composition root (DI). Modul lain hanya menerima objek lewat Depends."""

from __future__ import annotations

from functools import lru_cache

from sqlalchemy.orm import sessionmaker

from app.application.services.auth import AuthService
from app.application.services.bookings import BookingService
from app.application.services.catalog import CatalogService
from app.application.services.payments import PaymentService
from app.application.services.reports import ReportService, UserService
from app.application.services.reviews import ReviewService
from app.core.config import Settings, get_settings
from app.domain.ports.services import Clock, FileStorage, PasswordHasher, TokenService, UnitOfWork
from app.infrastructure.clock.hotel_clock import HotelClock
from app.infrastructure.db.session import SessionLocal, get_session
from app.infrastructure.db.uow import SqlAlchemyUnitOfWork
from app.infrastructure.security.passwords import Argon2PasswordHasher
from app.infrastructure.security.tokens import JwtTokenService
from app.infrastructure.storage.local import LocalFileStorage


class Container:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.clock: Clock = HotelClock(settings.hotel_timezone)
        self.hasher: PasswordHasher = Argon2PasswordHasher()
        self.tokens: TokenService = JwtTokenService(settings)
        self.storage: FileStorage = LocalFileStorage(settings.proof_dir)

    def uow(self, session_factory: sessionmaker | None = None) -> UnitOfWork:
        return SqlAlchemyUnitOfWork(session_factory or SessionLocal)

    def auth(self, session_factory: sessionmaker | None = None) -> AuthService:
        factory = lambda: self.uow(session_factory)  # noqa: E731 - factory sederhana, satu baris
        return AuthService(factory, self.hasher, self.clock)

    def catalog(self, session_factory: sessionmaker | None = None) -> CatalogService:
        factory = lambda: self.uow(session_factory)  # noqa: E731
        return CatalogService(factory, self.clock)

    def bookings(self, session_factory: sessionmaker | None = None) -> BookingService:
        factory = lambda: self.uow(session_factory)  # noqa: E731
        return BookingService(factory, self.clock)

    def payments(self, session_factory: sessionmaker | None = None) -> PaymentService:
        factory = lambda: self.uow(session_factory)  # noqa: E731
        return PaymentService(factory, self.storage, self.clock, self.settings)

    def reviews(self, session_factory: sessionmaker | None = None) -> ReviewService:
        factory = lambda: self.uow(session_factory)  # noqa: E731
        return ReviewService(factory, self.clock)

    def reports(self, session_factory: sessionmaker | None = None) -> ReportService:
        factory = lambda: self.uow(session_factory)  # noqa: E731
        return ReportService(factory, self.clock)

    def users(self, session_factory: sessionmaker | None = None) -> UserService:
        factory = lambda: self.uow(session_factory)  # noqa: E731
        return UserService(factory)


@lru_cache
def get_container() -> Container:
    return Container(get_settings())


__all__ = ["Container", "get_container", "get_session"]
