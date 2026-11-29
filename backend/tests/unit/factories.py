"""Pembuat objek domain untuk unit test (tanpa database)."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from app.domain.entities.booking import Booking
from app.domain.entities.payment import Payment
from app.domain.entities.review import Review
from app.domain.entities.room import Room
from app.domain.entities.room_type import RoomType
from app.domain.entities.user import Admin, Guest
from app.domain.value_objects.date_range import DateRange
from app.domain.value_objects.money import Money
from app.domain.value_objects.rating import Rating

NOW = datetime(2026, 11, 29, 9, 0, tzinfo=timezone.utc)
TODAY = date(2026, 11, 29)


def room_type(capacity: int = 4, price: str = "500000.00") -> RoomType:
    rt = RoomType.create(
        name="Deluxe", description="Kamar dengan jendela kota", capacity=capacity,
        price_per_night=Money(Decimal(price)),
    )
    rt.id = 1
    return rt


def room(rt: RoomType | None = None, number: str = "201") -> Room:
    r = Room.create(room_number=number, room_type=rt or room_type())
    r.id = 10
    return r


def guest() -> Guest:
    g = Guest.register(
        name="Tamu Uji", email="tamu@uji.test", phone="081234567890",
        password_hash="hash", now=NOW,
    )
    g.id = 100
    return g


def admin() -> Admin:
    a = Admin.create(name="Admin Uji", email="admin@uji.test", password_hash="hash", now=NOW)
    a.id = 999
    return a


def date_range(start: date | None = None, end: date | None = None) -> DateRange:
    selected_start = start or TODAY + timedelta(days=3)
    return DateRange(selected_start, end or selected_start + timedelta(days=2))


def booking(r: Room | None = None, period: DateRange | None = None) -> Booking:
    selected = r or room()
    period = period or date_range()
    b = Booking.create(
        guest=guest(), room=selected, date_range=period, guest_count=2,
        total=period.nights * Money(Decimal("500000.00")), now=NOW,
    )
    b.id = 1000
    return b


def check_in_now(b: Booking) -> datetime:
    return NOW.replace(year=b.check_in_date.year, month=b.check_in_date.month, day=b.check_in_date.day)


def payment(b: Booking | None = None) -> Payment:
    selected = b or booking()
    p = Payment.create(booking=selected, amount=selected.total_amount)
    p.id = 2000
    return p


def review(b: Booking | None = None) -> Review:
    selected = b or booking()
    rv = Review.create(
        booking=selected, guest=selected.guest, rating=Rating(5),
        comment="Kamar bersih dan staf ramah", now=NOW,
    )
    rv.id = 3000
    return rv
