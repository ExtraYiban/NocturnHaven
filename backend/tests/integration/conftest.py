"""Integration test memakai PostgreSQL nyata (bukan SQLite) untuk FOR UPDATE."""

from __future__ import annotations

import os
from collections.abc import Iterator
from datetime import date, datetime, timedelta
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker
from zoneinfo import ZoneInfo

from app.core.config import get_settings

_test_url = os.environ.get("TEST_DATABASE_URL", "")
if not _test_url:
    _base_url = make_url(
        os.environ.get(
            "DATABASE_URL",
            "postgresql+psycopg://nocturnhaven:nocturnhaven@localhost:5432/nocturnhaven",
        )
    )
    _test_url = _base_url.set(database=f"{_base_url.database}_test").render_as_string(
        hide_password=False
    )
os.environ["DATABASE_URL"] = _test_url
get_settings.cache_clear()

from app.api.v1.deps import get_session_factory  # noqa: E402
from app.domain.entities.base import Entity  # noqa: E402
from app.domain.entities.room import Room  # noqa: E402
from app.domain.entities.room_type import RoomType  # noqa: E402
from app.domain.entities.user import Admin, Guest  # noqa: E402
from app.domain.value_objects.enums import Role, UserStatus  # noqa: E402
from app.domain.value_objects.money import Money  # noqa: E402
from app.infrastructure.clock.hotel_clock import HotelClock  # noqa: E402
from app.infrastructure.security.passwords import Argon2PasswordHasher  # noqa: E402
from app.main import app  # noqa: E402

engine = create_engine(_test_url, pool_pre_ping=True, future=True)
TestSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

CLOCK = HotelClock(get_settings().hotel_timezone)
HASHER = Argon2PasswordHasher()
ADMIN_EMAIL = "admin@integration.com"
ADMIN_PASSWORD = "Admin1234"
GUEST_EMAIL = "tamu@integration.com"
GUEST_PASSWORD = "Tamu1234"


@pytest.fixture
def db_session():
    Entity.metadata.drop_all(engine)
    Entity.metadata.create_all(engine)
    session = TestSession()
    now = CLOCK.now()
    admin = Admin.create(
        name="Admin Uji", email=ADMIN_EMAIL, password_hash=HASHER.hash(ADMIN_PASSWORD), now=now
    )
    guest = Guest.register(
        name="Tamu Uji", email=GUEST_EMAIL, phone="081234567890",
        password_hash=HASHER.hash(GUEST_PASSWORD), now=now,
    )
    session.add_all([admin, guest])
    session.flush()
    types = {}
    for name, capacity, price in (("Deluxe", 2, "500000.00"), ("Premier", 3, "900000.00")):
        room_type = RoomType.create(
            name=name, description=None, capacity=capacity,
            price_per_night=Money(Decimal(price)),
        )
        session.add(room_type)
        session.flush()
        types[name] = room_type
    rooms = {}
    for number in ("201", "202", "301", "302"):
        room_type = types["Deluxe" if number.startswith("2") else "Premier"]
        room = Room.create(room_number=number, room_type=room_type)
        session.add(room)
        session.flush()
        rooms[number] = room
    session.commit()
    yield session
    session.close()


@pytest.fixture
def client(db_session) -> Iterator[TestClient]:
    app.dependency_overrides[get_session_factory] = lambda: TestSession
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def login(client: TestClient, email: str = GUEST_EMAIL, password: str = GUEST_PASSWORD) -> None:
    response = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200, response.text


def login_admin(client: TestClient) -> None:
    login(client, ADMIN_EMAIL, ADMIN_PASSWORD)


def today() -> date:
    return CLOCK.today()


def iso(days: int = 0) -> str:
    return (today() + timedelta(days=days)).isoformat()


def room_id(db_session, number: str = "201") -> int:
    from sqlalchemy import select

    return db_session.scalar(select(Room.id).where(Room.room_number == number))
