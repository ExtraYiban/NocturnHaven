"""Contract test LSP: implementasi berbeda harus tunduk pada kontrak port yang sama."""

from __future__ import annotations

from abc import ABC
from datetime import date
from decimal import Decimal

import pytest

from app.core.exceptions import BusinessRuleViolation
from app.domain.entities.room import Room
from app.domain.entities.room_type import RoomType
from app.domain.entities.user import Admin, Guest, User
from app.domain.ports.repositories import (
    IBookingReader,
    IBookingWriter,
    IPaymentRepository,
    IReviewRepository,
    IRoomRepository,
    IRoomTypeRepository,
    IUserRepository,
)
from app.domain.ports.services import PaymentVerifier
from app.domain.value_objects.date_range import DateRange
from app.domain.value_objects.enums import RoomStatus
from app.domain.value_objects.money import Money
from tests.unit.factories import NOW, admin, booking, guest


class InMemoryUsers(IUserRepository):
    def __init__(self) -> None:
        self.items: dict[int, Guest] = {}

    def add(self, user) -> Guest:
        user.id = len(self.items) + 1
        self.items[user.id] = user
        return user

    def get(self, user_id: int):
        return self.items.get(user_id)

    def get_by_email(self, email: str):
        return next((u for u in self.items.values() if u.email == email), None)

    def list_guests(self, page: int, page_size: int):
        rows = list(self.items.values())[(page - 1) * page_size : page * page_size]
        return rows, len(self.items)


class InMemoryRooms(IRoomRepository):
    def __init__(self) -> None:
        self.items: dict[int, Room] = {}

    def add(self, room: Room) -> Room:
        room.id = len(self.items) + 1
        self.items[room.id] = room
        return room

    def get(self, room_id: int):
        return self.items.get(room_id)

    def get_by_number(self, number: str):
        return next((r for r in self.items.values() if r.room_number == number), None)

    def list_all(self):
        return list(self.items.values())

    def list_available(self, date_range: DateRange, guests: int):
        return [r for r in self.items.values() if r.room_type.capacity >= guests]

    def lock_by_id(self, room_id: int):
        return self.get(room_id)

    def has_bookings(self, room_id: int):
        return False

    def count_by_status(self):
        return {}

    def delete(self, room: Room) -> None:
        self.items.pop(room.id, None)


@pytest.fixture(params=[InMemoryUsers, InMemoryRooms], ids=["users", "rooms"])
def memory_repo(request):
    return request.param()


def test_repo_kontrak_add_dan_get(memory_repo) -> None:
    if isinstance(memory_repo, InMemoryUsers):
        entity = guest()
        entity.id = None  # type: ignore[assignment]
        saved = memory_repo.add(entity)
        assert memory_repo.get(saved.id) is saved
        assert memory_repo.get_by_email("tamu@uji.test") is saved
        rows, total = memory_repo.list_guests(1, 10)
        assert total == 1 and rows == [saved]
    else:
        rt = RoomType.create(
            name="Standard", description=None, capacity=2, price_per_night=Money(Decimal("1"))
        )
        r = Room.create(room_number="101", room_type=rt)
        r.id = None  # type: ignore[assignment]
        saved = memory_repo.add(r)
        assert memory_repo.get(saved.id) is saved
        assert memory_repo.get_by_number("101") is saved
        assert memory_repo.list_all() == [saved]


def test_semua_port_repository_adalah_abc() -> None:
    for port in (
        IUserRepository,
        IRoomTypeRepository,
        IRoomRepository,
        IBookingReader,
        IBookingWriter,
        IPaymentRepository,
        IReviewRepository,
    ):
        assert issubclass(port, ABC)
        assert port.__abstractmethods__


def test_user_polimorfik_dan_enkapsulasi_room() -> None:
    g = guest()
    a = admin()
    assert isinstance(g, User) and isinstance(a, User)
    assert g.home_path == "/rooms" and a.home_path == "/admin"
    assert "booking:create" in g.permissions and "booking:create" not in a.permissions
    assert "payment:verify" in a.permissions and "payment:verify" not in g.permissions
    with pytest.raises(BusinessRuleViolation):
        a.deactivate()

    rt = RoomType.create(
        name="Standard", description=None, capacity=2, price_per_night=Money(Decimal("500000"))
    )
    r = Room.create(room_number="101", room_type=rt)
    assert r.status == RoomStatus.CLEAN
    r.mark_dirty()
    assert r.status == RoomStatus.DIRTY
    r.set_maintenance()
    assert r.status == RoomStatus.MAINTENANCE
    r.mark_clean()
    assert r.status == RoomStatus.CLEAN


def test_payment_service_mengimplementasikan_payment_verifier() -> None:
    from app.application.services.payments import PaymentService

    assert issubclass(PaymentService, PaymentVerifier)
