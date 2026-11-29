"""Dependensi FastAPI: autentikasi cookie, otorisasi server, dan services."""

from __future__ import annotations

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.orm import Session, sessionmaker

from app.application.services.auth import AuthService
from app.application.services.bookings import BookingService
from app.application.services.catalog import CatalogService
from app.application.services.payments import PaymentService
from app.application.services.reports import ReportService, UserService
from app.application.services.reviews import ReviewService
from app.core.container import Container, get_container
from app.core.exceptions import AuthenticationError, PermissionDeniedError
from app.domain.entities.user import User
from app.domain.ports.services import PaymentVerifier
from app.domain.value_objects.enums import Role
from app.infrastructure.db.session import SessionLocal

COOKIE_NAME = "hotel_session"


def get_session_factory() -> sessionmaker[Session]:
    return SessionLocal


SessionFactory = Annotated[sessionmaker[Session], Depends(get_session_factory)]
ContainerDep = Annotated[Container, Depends(get_container)]


def auth_service(container: ContainerDep, factory: SessionFactory) -> AuthService:
    return container.auth(factory)


def catalog_service(container: ContainerDep, factory: SessionFactory) -> CatalogService:
    return container.catalog(factory)


def booking_service(container: ContainerDep, factory: SessionFactory) -> BookingService:
    return container.bookings(factory)


def payment_service(container: ContainerDep, factory: SessionFactory) -> PaymentService:
    return container.payments(factory)


def payment_verifier(container: ContainerDep, factory: SessionFactory) -> PaymentVerifier:
    return container.payments(factory)


def review_service(container: ContainerDep, factory: SessionFactory) -> ReviewService:
    return container.reviews(factory)


def report_service(container: ContainerDep, factory: SessionFactory) -> ReportService:
    return container.reports(factory)


def user_service(container: ContainerDep, factory: SessionFactory) -> UserService:
    return container.users(factory)


AuthServiceDep = Annotated[AuthService, Depends(auth_service)]
CatalogServiceDep = Annotated[CatalogService, Depends(catalog_service)]
BookingServiceDep = Annotated[BookingService, Depends(booking_service)]
PaymentServiceDep = Annotated[PaymentService, Depends(payment_service)]
PaymentVerifierDep = Annotated[PaymentVerifier, Depends(payment_verifier)]
ReviewServiceDep = Annotated[ReviewService, Depends(review_service)]
ReportServiceDep = Annotated[ReportService, Depends(report_service)]
UserServiceDep = Annotated[UserService, Depends(user_service)]


def current_user(request: Request, auth: AuthServiceDep, container: ContainerDep) -> User:
    token = request.cookies.get(COOKIE_NAME)
    user_id = container.tokens.decode(token) if token else None
    if user_id is None:
        raise AuthenticationError("Sesi tidak valid. Silakan masuk kembali.")
    user = auth.get_by_id(user_id)
    if user is None:
        raise AuthenticationError("Sesi tidak valid. Silakan masuk kembali.")
    return user


CurrentUser = Annotated[User, Depends(current_user)]


def require_guest(user: CurrentUser) -> User:
    if user.role != Role.GUEST:
        raise PermissionDeniedError("Fitur ini hanya tersedia untuk Guest")
    return user


def require_admin(user: CurrentUser) -> User:
    if user.role != Role.ADMIN:
        raise PermissionDeniedError("Fitur ini hanya tersedia untuk Admin")
    return user


GuestUser = Annotated[User, Depends(require_guest)]
AdminUser = Annotated[User, Depends(require_admin)]


def pagination(page: int = 1, page_size: int = 20) -> tuple[int, int]:
    if page < 1 or page_size < 1 or page_size > 100:
        from app.core.exceptions import ValidationError

        raise ValidationError("Halaman dan ukuran halaman harus antara 1 dan 100")
    return page, page_size


Pagination = Annotated[tuple[int, int], Depends(pagination)]


def hotel_today(container: ContainerDep):
    return container.clock.today()
