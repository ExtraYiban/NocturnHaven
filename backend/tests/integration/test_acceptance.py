"""Bukti otomatis AC-01 sampai AC-11 pada API nyata + PostgreSQL."""

from __future__ import annotations

import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

from fastapi.testclient import TestClient
from sqlalchemy import func, insert, select

from app.domain.entities.booking import Booking
from app.domain.entities.room import Room
from app.domain.entities.room_type import RoomType
from app.domain.entities.user import Guest
from tests.integration.conftest import (
    ADMIN_EMAIL,
    ADMIN_PASSWORD,
    GUEST_EMAIL,
    GUEST_PASSWORD,
    iso,
    login,
    login_admin,
    room_id,
)


def create_booking(
    client: TestClient, rid: int, start: str | None = None, end: str | None = None, guests: int = 2
):
    return client.post(
        "/api/v1/bookings",
        json={
            "room_id": rid,
            "check_in_date": start or iso(1),
            "check_out_date": end or iso(3),
            "guest_count": guests,
        },
    )


def submit_payment(client: TestClient, booking_id: int, method: str = "BANK_TRANSFER"):
    return client.post(
        f"/api/v1/bookings/{booking_id}/payment",
        data={"method": method},
        files={"proof": ("bukti.pdf", b"%PDF-1.4 bukti uji", "application/pdf")}
        if method != "CASH"
        else None,
    )


def verify(client: TestClient, payment_id: int, decision: str = "APPROVE", reason: str | None = None):
    payload: dict[str, str] = {"decision": decision}
    if reason:
        payload["reason"] = reason
    return client.post(f"/api/v1/admin/payments/{payment_id}/verify", json=payload)


def test_ac01_registrasi_login_logout_dan_status_akun(client: TestClient) -> None:
    registered = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Tamu Baru",
            "email": "tamu.baru@contoh.com",
            "phone": "081299998888",
            "password": "Rahasia123",
        },
    )
    assert registered.status_code == 201, registered.text
    assert "berhasil" in registered.json()["message"]
    assert "hotel_session" not in registered.cookies
    wrong = client.post(
        "/api/v1/auth/login",
        json={"email": "tamu.baru@contoh.com", "password": "Salah1234"},
    )
    assert wrong.status_code == 401 and wrong.json()["error"]["code"] == "UNAUTHENTICATED"
    login(client, "tamu.baru@contoh.com", "Rahasia123")
    me = client.get("/api/v1/auth/me")
    assert me.status_code == 200 and me.json()["role"] == "GUEST"
    assert "password" not in me.json()
    assert client.post("/api/v1/auth/logout").status_code == 200
    assert client.get("/api/v1/auth/me").status_code == 401
    login_admin(client)
    assert client.get("/api/v1/auth/me").json()["role"] == "ADMIN"


def test_fr_user_admin_melihat_dan_mengubah_status_guest(client: TestClient) -> None:
    assert client.get("/api/v1/admin/users").status_code == 401
    login(client)
    assert client.get("/api/v1/admin/users").status_code == 403

    login_admin(client)
    admin_id = client.get("/api/v1/auth/me").json()["id"]
    assert client.patch(
        f"/api/v1/admin/users/{admin_id}/status", json={"status": "INACTIVE"}
    ).status_code == 409

    listing = client.get("/api/v1/admin/users", params={"page": 1, "page_size": 10})
    assert listing.status_code == 200, listing.text
    items = listing.json()["items"]
    assert items and all(item["role"] == "GUEST" for item in items)
    guest_id = next(item["id"] for item in items if item["email"] == GUEST_EMAIL)

    deactivated = client.patch(
        f"/api/v1/admin/users/{guest_id}/status", json={"status": "INACTIVE"}
    )
    assert deactivated.status_code == 200 and deactivated.json()["status"] == "INACTIVE"
    assert client.post("/api/v1/auth/logout").status_code == 200
    denied = client.post(
        "/api/v1/auth/login", json={"email": GUEST_EMAIL, "password": GUEST_PASSWORD}
    )
    assert denied.status_code == 401

    login_admin(client)
    reactivated = client.patch(
        f"/api/v1/admin/users/{guest_id}/status", json={"status": "ACTIVE"}
    )
    assert reactivated.status_code == 200 and reactivated.json()["status"] == "ACTIVE"

    # Uji pencabutan sesi langsung saat Guest sudah login lalu dinonaktifkan Admin.
    with TestClient(client.app) as session_guest:
        login(session_guest, GUEST_EMAIL, GUEST_PASSWORD)
        assert session_guest.get("/api/v1/auth/me").status_code == 200
        assert (
            client.patch(
                f"/api/v1/admin/users/{guest_id}/status", json={"status": "INACTIVE"}
            ).status_code
            == 200
        )
        assert session_guest.get("/api/v1/auth/me").status_code == 401
        assert (
            client.patch(
                f"/api/v1/admin/users/{guest_id}/status", json={"status": "ACTIVE"}
            ).status_code
            == 200
        )


def test_nfr_use_02_pesan_field_validasi_berbahasa_indonesia(client: TestClient) -> None:
    response = client.post("/api/v1/auth/register", json={"name": "Tamu"})
    assert response.status_code == 422
    payload = response.json()["error"]
    assert payload["message"] == "Beberapa input tidak valid. Periksa kembali formulir Anda."
    fields = payload["fields"]
    assert {"email", "phone", "password"}.issubset({item["field"] for item in fields})
    assert all(item["message"] == "Kolom ini wajib diisi" for item in fields)

    invalid_date = client.get(
        "/api/v1/availability",
        params={"check_in": "bukan-tanggal", "check_out": "2026-12-01", "guests": 1},
    )
    assert invalid_date.status_code == 422
    assert invalid_date.json()["error"]["fields"][0]["message"].startswith(
        "Format tanggal tidak valid"
    )


def test_ac02_admin_mengelola_room_type_dan_room(client: TestClient, db_session) -> None:
    login(client)
    assert client.get("/api/v1/admin/rooms").status_code == 403
    login_admin(client)
    created = client.post(
        "/api/v1/admin/room-types",
        json={"name": "Family", "description": "Untuk keluarga", "capacity": 5, "price_per_night": "1200000.00"},
    )
    assert created.status_code == 201, created.text
    rt_id = created.json()["id"]
    updated = client.put(
        f"/api/v1/admin/room-types/{rt_id}",
        json={"name": "Family Deluxe", "description": None, "capacity": 4, "price_per_night": "1300000.00"},
    )
    assert updated.status_code == 200

    room = client.post(
        "/api/v1/admin/rooms",
        json={"room_number": "501", "room_type_id": rt_id, "status": "CLEAN"},
    )
    assert room.status_code == 201, room.text
    rid = room.json()["id"]
    blocked = client.delete(f"/api/v1/admin/room-types/{rt_id}")
    assert blocked.status_code == 409 and "kamar" in blocked.json()["error"]["message"]
    changed = client.put(
        f"/api/v1/admin/rooms/{rid}",
        json={"room_number": "502", "room_type_id": rt_id, "status": "MAINTENANCE"},
    )
    assert changed.status_code == 200 and changed.json()["status"] == "MAINTENANCE"
    assert client.get("/api/v1/rooms").json()[0]["status"] in {"CLEAN", "DIRTY", "MAINTENANCE"}
    deleted = client.delete(f"/api/v1/admin/rooms/{rid}")
    assert deleted.status_code == 200, deleted.text
    assert client.delete(f"/api/v1/admin/room-types/{rt_id}").status_code == 200

    # D-13: kamar yang memiliki booking tidak dapat dihapus.
    login(client)
    booked_rid = room_id(db_session, "201")
    assert create_booking(client, booked_rid, iso(2), iso(4)).status_code == 201
    login_admin(client)
    blocked_room = client.delete(f"/api/v1/admin/rooms/{booked_rid}")
    assert blocked_room.status_code == 409 and "booking" in blocked_room.json()["error"]["message"].lower()


def test_ac03_availability_tidak_menawarkan_kamar_tumpang_tindih(
    client: TestClient, db_session
) -> None:
    rid = room_id(db_session)
    login(client)
    booking = create_booking(client, rid, iso(2), iso(4))
    assert booking.status_code == 201, booking.text
    overlap = client.get(
        "/api/v1/availability",
        params={"check_in": iso(3), "check_out": iso(5), "guests": 2},
    )
    assert overlap.status_code == 200
    assert rid not in [item["id"] for item in overlap.json()]
    touching = client.get(
        "/api/v1/availability",
        params={"check_in": iso(4), "check_out": iso(6), "guests": 2},
    )
    assert rid in [item["id"] for item in touching.json()]
    assert client.post(f"/api/v1/bookings/{booking.json()['id']}/cancel").status_code == 200
    freed = client.get(
        "/api/v1/availability",
        params={"check_in": iso(3), "check_out": iso(5), "guests": 2},
    )
    assert rid in [item["id"] for item in freed.json()]


def test_ac04_booking_valid_riwayat_dan_pembatalan(client: TestClient, db_session) -> None:
    rid = room_id(db_session)
    login(client)
    invalid = create_booking(client, rid, iso(3), iso(3))
    assert invalid.status_code == 422
    capacity = create_booking(client, rid, iso(2), iso(4), guests=9)
    assert capacity.status_code == 409 and "kapasitas" in capacity.json()["error"]["message"]
    created = create_booking(client, rid, iso(2), iso(4))
    assert created.status_code == 201
    data = created.json()
    assert data["nights"] == 2
    assert data["total_amount"] == "1000000.00"
    assert data["payment"]["status"] == "UNPAID"
    assert client.get(f"/api/v1/bookings/{data['id']}").json()["id"] == data["id"]
    history = client.get("/api/v1/bookings")
    assert history.status_code == 200 and history.json()["total"] == 1
    assert client.post(f"/api/v1/bookings/{data['id']}/cancel").status_code == 200
    assert client.get(f"/api/v1/bookings/{data['id']}").json()["status"] == "CANCELLED"
    assert client.post(f"/api/v1/bookings/{data['id']}/cancel").status_code == 409


def test_br12_pembatalan_pending_payment_harus_sebelum_check_in(
    client: TestClient, db_session
) -> None:
    rid = room_id(db_session)
    login(client)
    hari_ini = create_booking(client, rid, iso(0), iso(2))
    assert hari_ini.status_code == 201, hari_ini.text
    ditolak = client.post(f"/api/v1/bookings/{hari_ini.json()['id']}/cancel")
    assert ditolak.status_code == 409
    assert "sebelum tanggal check-in" in ditolak.json()["error"]["message"]

    esok = create_booking(client, room_id(db_session, "202"), iso(1), iso(3))
    assert esok.status_code == 201, esok.text
    assert client.post(f"/api/v1/bookings/{esok.json()['id']}/cancel").status_code == 200


def test_ac05_pembayaran_submisi_verifikasi_dan_penolakan(client: TestClient, db_session) -> None:
    rid = room_id(db_session)
    login(client)
    booking = create_booking(client, rid, iso(2), iso(4)).json()
    bid = booking["id"]
    missing_proof = client.post(
        f"/api/v1/bookings/{bid}/payment", data={"method": "BANK_TRANSFER"}
    )
    assert missing_proof.status_code == 422 and "Bukti" in missing_proof.json()["error"]["message"]
    submitted = submit_payment(client, bid)
    assert submitted.status_code == 200, submitted.text
    pid = submitted.json()["id"]
    assert submitted.json()["status"] == "PENDING_VERIFICATION"
    proof = client.get(f"/api/v1/payments/{pid}/proof")
    assert proof.status_code == 200 and proof.headers["content-type"].startswith("application/pdf")
    login_admin(client)
    queue = client.get("/api/v1/admin/payments", params={"status": "PENDING_VERIFICATION"})
    assert queue.status_code == 200 and queue.json()["total"] == 1
    approved = verify(client, pid)
    assert approved.status_code == 200 and approved.json()["status"] == "VERIFIED"
    assert client.get(f"/api/v1/bookings/{bid}").json()["status"] == "CONFIRMED"
    assert verify(client, pid).status_code == 409

    # Penolakan: booking tetap PENDING_PAYMENT, antrean admin tidak menampilkannya.
    login(client)
    second = create_booking(client, room_id(db_session, "202"), iso(2), iso(4)).json()
    pid2 = submit_payment(client, second["id"]).json()["id"]
    login_admin(client)
    rejected = verify(client, pid2, "REJECT")
    assert rejected.status_code == 200 and rejected.json()["status"] == "REJECTED"
    assert client.get(f"/api/v1/bookings/{second['id']}").json()["status"] == "PENDING_PAYMENT"
    assert client.get("/api/v1/admin/payments", params={"status": "PENDING_VERIFICATION"}).json()["total"] == 0
    all_payments = client.get("/api/v1/admin/payments", params={"status": "ALL"})
    assert all_payments.status_code == 200 and all_payments.json()["total"] == 2


def test_ac06_check_in_hanya_untuk_booking_yang_memenuhi_syarat(
    client: TestClient, db_session
) -> None:
    rid = room_id(db_session)
    login(client)
    early = create_booking(client, rid, iso(2), iso(4)).json()
    pid = submit_payment(client, early["id"]).json()["id"]
    login_admin(client)
    verify(client, pid)
    denied = client.post(f"/api/v1/admin/bookings/{early['id']}/check-in")
    assert denied.status_code == 409 and "Belum saatnya" in denied.json()["error"]["message"]

    login(client)
    today_booking = create_booking(client, room_id(db_session, "202"), iso(0), iso(2)).json()
    pid2 = submit_payment(client, today_booking["id"]).json()["id"]
    login_admin(client)
    verify(client, pid2)
    checked_in = client.post(f"/api/v1/admin/bookings/{today_booking['id']}/check-in")
    assert checked_in.status_code == 200, checked_in.text
    assert checked_in.json()["status"] == "CHECKED_IN"
    assert checked_in.json()["checked_in_at"] is not None
    assert client.post(f"/api/v1/admin/bookings/{today_booking['id']}/check-in").status_code == 409


def test_ac07_check_out_membuat_kamar_dirty(client: TestClient, db_session) -> None:
    rid = room_id(db_session)
    login(client)
    booking = create_booking(client, rid, iso(0), iso(2)).json()
    pid = submit_payment(client, booking["id"]).json()["id"]
    login_admin(client)
    verify(client, pid)
    client.post(f"/api/v1/admin/bookings/{booking['id']}/check-in")
    done = client.post(f"/api/v1/admin/bookings/{booking['id']}/check-out")
    assert done.status_code == 200 and done.json()["status"] == "CHECKED_OUT"
    assert done.json()["checked_out_at"] is not None
    rooms = client.get("/api/v1/rooms").json()
    assert next(r for r in rooms if r["id"] == rid)["status"] == "DIRTY"
    assert client.post(f"/api/v1/admin/bookings/{booking['id']}/check-out").status_code == 409
    cleaned = client.put(
        f"/api/v1/admin/rooms/{rid}",
        json={"room_number": "201", "room_type_id": rooms[0]["room_type_id"], "status": "CLEAN"},
    )
    assert cleaned.status_code == 200 and cleaned.json()["status"] == "CLEAN"


def test_ac08_review_satu_kali_setelah_check_out(client: TestClient, db_session) -> None:
    rid = room_id(db_session)
    login(client)
    pending = create_booking(client, rid, iso(2), iso(4)).json()
    too_early = client.post(
        f"/api/v1/bookings/{pending['id']}/review", json={"rating": 5, "comment": "Baik"}
    )
    assert too_early.status_code == 409
    booking = create_booking(client, room_id(db_session, "202"), iso(0), iso(2)).json()
    pid = submit_payment(client, booking["id"]).json()["id"]
    login_admin(client)
    verify(client, pid)
    client.post(f"/api/v1/admin/bookings/{booking['id']}/check-in")
    client.post(f"/api/v1/admin/bookings/{booking['id']}/check-out")
    login(client)
    review = client.post(
        f"/api/v1/bookings/{booking['id']}/review",
        json={"rating": 4, "comment": "Kamar bersih"},
    )
    assert review.status_code == 201, review.text
    again = client.post(
        f"/api/v1/bookings/{booking['id']}/review", json={"rating": 5, "comment": "Lagi"}
    )
    assert again.status_code == 409
    detail = client.get(f"/api/v1/bookings/{booking['id']}").json()
    assert detail["review"]["rating"] == 4


def test_ac09_otorisasi_guest_tidak_bisa_admin_atau_booking_orang_lain(
    client: TestClient, db_session
) -> None:
    login(client)
    assert client.get("/api/v1/admin/users").status_code == 403
    assert client.get("/api/v1/admin/reports/summary").status_code == 403
    assert client.post("/api/v1/admin/rooms", json={}).status_code == 403
    mine = create_booking(client, room_id(db_session), iso(2), iso(4)).json()
    assert client.get(f"/api/v1/bookings/{mine['id']}").status_code == 200

    registered = client.post(
        "/api/v1/auth/register",
        json={"name": "Tamu Kedua", "email": "kedua@contoh.com", "phone": "081277776666", "password": "Rahasia123"},
    )
    assert registered.status_code == 201
    login(client, "kedua@contoh.com", "Rahasia123")
    other = create_booking(client, room_id(db_session, "202"), iso(2), iso(4)).json()
    login(client, GUEST_EMAIL, GUEST_PASSWORD)
    hidden = client.get(f"/api/v1/bookings/{other['id']}")
    assert hidden.status_code == 404 and hidden.json()["error"]["code"] == "NOT_FOUND"
    assert client.post(f"/api/v1/bookings/{other['id']}/cancel").status_code == 404
    assert client.post(
        f"/api/v1/bookings/{other['id']}/payment", data={"method": "CASH"}
    ).status_code == 404


def test_ac10_laporan_dasar(client: TestClient, db_session) -> None:
    login_admin(client)
    empty = client.get("/api/v1/admin/reports/summary")
    assert empty.status_code == 200 and empty.json()["bookings"]["PENDING_PAYMENT"] == 0

    login(client)
    rid = room_id(db_session)
    first = create_booking(client, rid, iso(2), iso(4)).json()
    pid = submit_payment(client, first["id"]).json()["id"]
    second = create_booking(client, room_id(db_session, "202"), iso(2), iso(4)).json()
    submit_payment(client, second["id"])
    login_admin(client)
    verify(client, pid)
    report = client.get("/api/v1/admin/reports/summary").json()
    assert report["bookings"]["CONFIRMED"] == 1
    assert report["bookings"]["PENDING_PAYMENT"] == 1
    assert report["payments"]["verified_count"] == 1
    assert report["payments"]["verified_total"] == "1000000.00"
    assert report["rooms"]["CLEAN"] == 4
    needing = client.get("/api/v1/admin/bookings/needing-action")
    assert needing.status_code == 200
    assert any(item["id"] == second["id"] for item in needing.json())


def test_ac11_alur_lengkap_registrasi_sampai_review(client: TestClient, db_session) -> None:
    client.post(
        "/api/v1/auth/register",
        json={
            "name": "Tamu Lengkap", "email": "lengkap@contoh.com",
            "phone": "081266665555", "password": "Rahasia123",
        },
    )
    client.post(
        "/api/v1/auth/login",
        json={"email": "lengkap@contoh.com", "password": "Rahasia123"},
    )
    available = client.get(
        "/api/v1/availability",
        params={"check_in": iso(0), "check_out": iso(2), "guests": 2},
    ).json()
    rid = next(r["id"] for r in available if r["room_number"] == "201")
    booking = create_booking(client, rid, iso(0), iso(2)).json()
    assert booking["status"] == "PENDING_PAYMENT"
    payment = submit_payment(client, booking["id"]).json()
    login_admin(client)
    assert verify(client, payment["id"]).json()["status"] == "VERIFIED"
    assert client.post(
        f"/api/v1/admin/bookings/{booking['id']}/check-in"
    ).json()["status"] == "CHECKED_IN"
    assert client.post(
        f"/api/v1/admin/bookings/{booking['id']}/check-out"
    ).json()["status"] == "CHECKED_OUT"
    login(client, "lengkap@contoh.com", "Rahasia123")
    review = client.post(
        f"/api/v1/bookings/{booking['id']}/review",
        json={"rating": 5, "comment": "Pengalaman menginap menyenangkan"},
    )
    assert review.status_code == 201
    assert client.get(f"/api/v1/bookings/{booking['id']}").json()["review"]["comment"] == (
        "Pengalaman menginap menyenangkan"
    )


def test_konkurensi_double_booking_dicegah(client: TestClient, db_session) -> None:
    from app.main import app

    rid = room_id(db_session)

    def attempt(_: int) -> int:
        with TestClient(app) as thread_client:
            login(thread_client)
            response = create_booking(thread_client, rid, iso(5), iso(7))
            return response.status_code

    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(attempt, range(6)))
    assert results.count(201) == 1, results
    assert results.count(409) == 5, results
    count = db_session.scalar(select(func.count()).select_from(Booking).where(Booking.room_id == rid))
    assert count == 1


def test_audit_performa_200_kamar_2000_booking(client: TestClient, db_session) -> None:
    from app.main import app

    login_admin(client)
    rt_id = db_session.scalar(select(RoomType.id).where(RoomType.name == "Deluxe"))
    now = datetime.now(ZoneInfo("Asia/Jakarta"))
    db_session.execute(
        insert(Room),
        [
            {
                "room_type_id": rt_id,
                "room_number": f"9{i:03d}",
                "_status": "CLEAN",
            }
            for i in range(200)
        ],
    )
    db_session.flush()
    target_rooms = db_session.scalars(select(Room.id).where(Room.room_number.like("9%"))).all()
    guest_id = db_session.scalar(select(Guest.id))
    start = date.today() + timedelta(days=40)
    db_session.execute(
        insert(Booking),
        [
            {
                "guest_id": guest_id,
                "room_id": target_rooms[i % len(target_rooms)],
                "check_in_date": start + timedelta(days=(i % 30)),
                "check_out_date": start + timedelta(days=(i % 30) + 1),
                "guest_count": 2,
                "_status": "CONFIRMED",
                "total_amount": Decimal("500000.00"),
                "created_at": now,
            }
            for i in range(2000)
        ],
    )
    db_session.commit()

    started_home = time.perf_counter()
    room_types = client.get("/api/v1/room-types")
    elapsed_home = time.perf_counter() - started_home
    assert room_types.status_code == 200 and len(room_types.json()) >= 2
    print(f"AUDIT-PERF katalog beranda: {elapsed_home:.3f}s")
    assert elapsed_home < 2.0, f"Katalog beranda memakan {elapsed_home:.2f}s"

    started = time.perf_counter()
    response = client.get(
        "/api/v1/availability",
        params={"check_in": iso(1), "check_out": iso(3), "guests": 2},
    )
    elapsed = time.perf_counter() - started
    assert response.status_code == 200, response.text
    print(f"AUDIT-PERF availability: {elapsed:.3f}s")
    assert elapsed < 2.0, f"Availability memakan {elapsed:.2f}s"

    started = time.perf_counter()
    admin_page = client.get("/api/v1/admin/bookings", params={"page": 1, "page_size": 20})
    elapsed_admin = time.perf_counter() - started
    assert admin_page.status_code == 200 and admin_page.json()["total"] >= 2000
    print(f"AUDIT-PERF daftar booking: {elapsed_admin:.3f}s")
    assert elapsed_admin < 2.0, f"Daftar booking memakan {elapsed_admin:.2f}s"


def test_riwayat_bukti_dan_alasan_penolakan(client: TestClient, db_session) -> None:
    """Bukti ditolak tetap tercatat; unggahan ulang menambah entri riwayat."""
    login(client)
    booking = create_booking(client, room_id(db_session, "201"), iso(2), iso(4)).json()
    payment_id = submit_payment(client, booking["id"]).json()["id"]
    login_admin(client)
    detail = client.get(f"/api/v1/admin/payments/{payment_id}")
    assert detail.status_code == 200, detail.text
    assert len(detail.json()["proofs"]) == 1
    assert detail.json()["proofs"][0]["original_name"] == "bukti.pdf"

    rejected = verify(client, payment_id, "REJECT", "Jumlah pada bukti tidak sesuai")
    assert rejected.status_code == 200
    assert rejected.json()["rejection_reason"] == "Jumlah pada bukti tidak sesuai"
    assert client.get(f"/api/v1/bookings/{booking['id']}").json()["payment"]["rejection_reason"]

    login(client)
    resubmitted = submit_payment(client, booking["id"])
    assert resubmitted.status_code == 200, resubmitted.text
    assert resubmitted.json()["rejection_reason"] is None
    login_admin(client)
    history = client.get(f"/api/v1/admin/payments/{payment_id}").json()["proofs"]
    assert len(history) == 2 and [item["id"] for item in history] == sorted(
        item["id"] for item in history
    )


def test_laporan_grafik_dan_distribusi_tipe(client: TestClient, db_session) -> None:
    login(client)
    booking = create_booking(client, room_id(db_session), iso(2), iso(4))
    assert booking.status_code == 201
    login_admin(client)
    series = client.get("/api/v1/admin/reports/timeseries", params={"days": 7})
    assert series.status_code == 200, series.text
    assert len(series.json()) == 7
    assert sum(day["bookings"] for day in series.json()) >= 1
    assert all("revenue" in day for day in series.json())
    invalid = client.get("/api/v1/admin/reports/timeseries", params={"days": 8})
    assert invalid.status_code == 409
    assert invalid.json()["error"]["code"] == "BUSINESS_RULE_VIOLATION"
    assert "7, 30, atau 90 hari" in invalid.json()["error"]["message"]
    breakdown = client.get("/api/v1/admin/reports/room-types")
    assert breakdown.status_code == 200 and len(breakdown.json()) >= 1
    assert breakdown.json()[0]["bookings"] >= 1
