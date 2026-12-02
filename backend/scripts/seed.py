"""Seed data MVP: di development membuat data demo; di produksi hanya memastikan akun Admin awal."""

from __future__ import annotations

import argparse
import sys
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

_BACKEND_ROOT = str(Path(__file__).resolve().parents[1])
if _BACKEND_ROOT not in sys.path:
    sys.path.insert(0, _BACKEND_ROOT)

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import DEFAULT_ADMIN_PASSWORD, get_settings, is_placeholder_secret
from app.domain.entities.booking import Booking
from app.domain.entities.payment import Payment
from app.domain.entities.review import Review
from app.domain.entities.room import Room
from app.domain.entities.room_type import RoomType
from app.domain.entities.user import Admin, Guest, User
from app.domain.payment_methods.registry import method_for
from app.domain.value_objects.date_range import DateRange
from app.domain.value_objects.enums import PaymentMethodCode, Role
from app.domain.value_objects.money import Money
from app.domain.value_objects.rating import Rating
from app.infrastructure.clock.hotel_clock import HotelClock
from app.infrastructure.db.session import SessionLocal
from app.infrastructure.security.passwords import Argon2PasswordHasher
from app.infrastructure.storage.local import LocalFileStorage

settings = get_settings()
hasher = Argon2PasswordHasher()
clock = HotelClock(settings.hotel_timezone)
storage = LocalFileStorage(settings.proof_dir)
_SEED_PDF = (
    b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n"
    b"2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n"
    b"3 0 obj<</Type/Page/MediaBox[0 0 200 200]/Parent 2 0 R>>endobj\n"
    b"trailer<</Root 1 0 R>>\n%%EOF\n"
)

ROOM_TYPES = [
    ("Standard", "Kamar nyaman dengan fasilitas dasar lengkap.", 2, "650000.00"),
    ("Deluxe", "Ruang lebih luas dengan jendela menghadap kota.", 3, "950000.00"),
    ("Suite", "Ruang keluarga terpisah dan pemandangan kota.", 4, "1500000.00"),
]
ROOM_NUMBERS = ["201", "202", "203", "204", "301", "302", "303", "304", "401", "402", "403", "404"]


def ensure_admin(session: Session) -> Admin | None:
    """Pastikan minimal satu akun Admin ada secara idempoten (aman untuk bootstrap produksi)."""
    existing_admin = session.scalar(
        select(User).where(User._role == Role.ADMIN.value).limit(1)
    )
    if existing_admin is not None:
        print(f"Seed Admin dilewati: akun Admin sudah ada ({existing_admin.email}).")
        return None

    target_email = settings.admin_email.strip().lower()
    existing_email = session.scalar(select(User).where(User.email == target_email))
    if existing_email is not None:
        print(f"Seed Admin dilewati: email {target_email} sudah terdaftar.")
        return None

    if settings.is_production and (
        settings.admin_password == DEFAULT_ADMIN_PASSWORD
        or is_placeholder_secret(settings.admin_password)
        or len(settings.admin_password.strip()) < 8
    ):
        raise RuntimeError(
            "Menolak membuat Admin produksi dengan ADMIN_PASSWORD default/placeholder atau kurang dari 8 karakter. Ubah ADMIN_PASSWORD di .env."
        )

    admin = Admin.create(
        name="Administrator",
        email=target_email,
        password_hash=hasher.hash(settings.admin_password),
        now=clock.now(),
    )
    session.add(admin)
    session.commit()
    print(f"Bootstrap Admin selesai: {admin.email}")
    return admin


def seed(session: Session, *, include_demo: bool = True) -> None:
    if not include_demo:
        ensure_admin(session)
        return

    if (session.scalar(select(func.count()).select_from(Room)) or 0) > 0:
        print("Seed dilewati: data kamar sudah ada.")
        return

    now = clock.now()
    today = now.date()
    admin = Admin.create(
        name="Administrator",
        email=settings.admin_email.lower(),
        password_hash=hasher.hash(settings.admin_password),
        now=now,
    )
    guest = Guest.register(
        name="Tamu Demo",
        email="tamu@nocturnhaven.com",
        phone="081234567890",
        password_hash=hasher.hash("Tamu1234"),
        now=now,
    )
    session.add_all([admin, guest])
    session.flush()

    types: dict[str, RoomType] = {}
    for name, description, capacity, price in ROOM_TYPES:
        room_type = RoomType.create(
            name=name, description=description, capacity=capacity,
            price_per_night=Money(Decimal(price)),
        )
        session.add(room_type)
        session.flush()
        types[name] = room_type

    rooms: dict[str, Room] = {}
    for index, number in enumerate(ROOM_NUMBERS):
        type_name = "Standard" if number.startswith("2") else "Deluxe" if number.startswith("3") else "Suite"
        room = Room.create(room_number=number, room_type=types[type_name])
        if number in {"204", "404"}:
            room.set_maintenance()
        elif number == "203":
            room.mark_dirty()
        session.add(room)
        session.flush()
        rooms[number] = room

    def add_booking(number: str, start: date, end: date, guests: int, status: str) -> Booking:
        room = rooms[number]
        period = DateRange(start, end)
        booking = Booking.create(
            guest=guest, room=room, date_range=period, guest_count=guests,
            total=types[room.room_type.name].price.times(period.nights), now=now,
        )
        session.add(booking)
        session.flush()
        payment = Payment.create(booking=booking, amount=booking.total_amount)
        session.add(payment)
        session.flush()
        if status in {"PENDING_VERIFICATION", "VERIFIED"}:
            stored_name = storage.save(_SEED_PDF, "pdf")
            payment.record_proof(
                stored_name=stored_name,
                original_name="seed-bukti.pdf",
                mime_type="application/pdf",
                now=now,
            )
            payment.submit(method_for(PaymentMethodCode.BANK_TRANSFER), stored_name)
        if status == "VERIFIED":
            payment.verify(admin, now)
        if booking.status.value == "CONFIRMED" and status == "CHECKED_IN":
            booking.check_in(now.replace(year=start.year, month=start.month, day=start.day), room)
        if booking.status.value == "CONFIRMED" and status == "CHECKED_OUT":
            booking.check_in(now.replace(year=start.year, month=start.month, day=start.day), room)
            booking.check_out(now.replace(year=end.year, month=end.month, day=end.day), room)
        if status == "CANCELLED":
            booking.cancel(now)
        session.flush()
        return booking

    add_booking("202", today + timedelta(days=2), today + timedelta(days=4), 2, "PENDING_VERIFICATION")
    add_booking("302", today + timedelta(days=5), today + timedelta(days=7), 3, "VERIFIED")
    add_booking("303", today, today + timedelta(days=2), 2, "CHECKED_IN")
    past = add_booking("304", today - timedelta(days=4), today - timedelta(days=2), 2, "CHECKED_OUT")
    session.add(
        Review.create(
            booking=past, guest=guest, rating=Rating(5),
            comment="Kamar bersih dan staf sangat membantu.", now=now,
        )
    )
    add_booking("402", today + timedelta(days=9), today + timedelta(days=11), 4, "CANCELLED")
    session.commit()
    print(
        f"Seed selesai: Admin={admin.email}, Guest={guest.email}, "
        f"tipe={len(types)}, kamar={len(rooms)}, booking=5."
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Inisialisasi data Nocturn Haven")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--demo", action="store_true", help="Isi data demo lengkap (kamar & reservasi contoh)")
    mode.add_argument("--admin-only", action="store_true", help="Hanya pastikan akun Admin awal ada")
    args = parser.parse_args()

    include_demo = settings.should_seed_demo
    if args.demo:
        include_demo = True
    elif args.admin_only:
        include_demo = False

    session = SessionLocal()
    try:
        seed(session, include_demo=include_demo)
    finally:
        session.close()


if __name__ == "__main__":
    main()
