"""UnitOfWork: satu transaksi untuk setiap operasi ubah-data (NFR-REL-01)."""

from __future__ import annotations

from collections.abc import Callable
from types import TracebackType

from sqlalchemy.orm import Session, sessionmaker

from app.domain.ports.repositories import (
    IBookingReader,
    IBookingWriter,
    IPaymentRepository,
    IReviewRepository,
    IRoomRepository,
    IRoomTypeRepository,
    IUserRepository,
)
from app.domain.ports.services import UnitOfWork
from app.infrastructure.repositories.bookings import SqlAlchemyBookingRepository
from app.infrastructure.repositories.payments import SqlAlchemyPaymentRepository
from app.infrastructure.repositories.reviews import SqlAlchemyReviewRepository
from app.infrastructure.repositories.rooms import SqlAlchemyRoomRepository
from app.infrastructure.repositories.room_types import SqlAlchemyRoomTypeRepository
from app.infrastructure.repositories.users import SqlAlchemyUserRepository


class SqlAlchemyUnitOfWork(UnitOfWork):
    def __init__(self, session_factory: sessionmaker[Session]) -> None:
        self._session_factory = session_factory
        self._session: Session | None = None
        self._users: IUserRepository | None = None
        self._room_types: IRoomTypeRepository | None = None
        self._rooms: IRoomRepository | None = None
        self._bookings: SqlAlchemyBookingRepository | None = None
        self._payments: IPaymentRepository | None = None
        self._reviews: IReviewRepository | None = None

    def __enter__(self) -> SqlAlchemyUnitOfWork:
        self._session = self._session_factory()
        self._users = SqlAlchemyUserRepository(self._session)
        self._room_types = SqlAlchemyRoomTypeRepository(self._session)
        self._rooms = SqlAlchemyRoomRepository(self._session)
        self._bookings = SqlAlchemyBookingRepository(self._session)
        self._payments = SqlAlchemyPaymentRepository(self._session)
        self._reviews = SqlAlchemyReviewRepository(self._session)
        return self

    def __exit__(
        self,
        exc_type: type[BaseException] | None,
        exc: BaseException | None,
        tb: TracebackType | None,
    ) -> None:
        assert self._session is not None
        try:
            if exc_type is None:
                self._session.commit()
            else:
                self._session.rollback()
        finally:
            self._session.close()
            self._session = None

    def commit(self) -> None:
        assert self._session is not None
        self._session.commit()

    def rollback(self) -> None:
        assert self._session is not None
        self._session.rollback()

    @property
    def session(self) -> Session:
        assert self._session is not None, "UnitOfWork harus dipakai dalam blok with"
        return self._session

    @property
    def users(self) -> IUserRepository:
        assert self._users is not None
        return self._users

    @property
    def room_types(self) -> IRoomTypeRepository:
        assert self._room_types is not None
        return self._room_types

    @property
    def rooms(self) -> IRoomRepository:
        assert self._rooms is not None
        return self._rooms

    @property
    def bookings(self) -> IBookingReader:
        assert self._bookings is not None
        return self._bookings

    @property
    def booking_writer(self) -> IBookingWriter:
        assert self._bookings is not None
        return self._bookings

    @property
    def payments(self) -> IPaymentRepository:
        assert self._payments is not None
        return self._payments

    @property
    def reviews(self) -> IReviewRepository:
        assert self._reviews is not None
        return self._reviews


def uow_factory_for(session_factory: Callable[[], Session]) -> Callable[[], UnitOfWork]:
    """Factory untuk test: menghasilkan UoW dengan session factory tertentu."""

    def factory() -> UnitOfWork:
        return SqlAlchemyUnitOfWork(session_factory)  # type: ignore[arg-type]

    return factory
