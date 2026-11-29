"""Semua transisi Booking valid dan invalid lewat state pattern."""

from __future__ import annotations

from datetime import date, timedelta

import pytest

from app.core.exceptions import BusinessRuleViolation
from app.domain.booking_states.registry import ALL_STATES, state_for
from app.domain.value_objects.enums import BookingStatus, RoomStatus
from tests.unit.factories import NOW, TODAY, booking, check_in_now, room


def make(state: BookingStatus):
    b = booking()
    if state != BookingStatus.PENDING_PAYMENT:
        b.confirm("VERIFIED")
    if state == BookingStatus.CHECKED_IN:
        b.check_in(check_in_now(b), b.room)
    if state == BookingStatus.CHECKED_OUT:
        b.check_in(check_in_now(b), b.room)
        b.check_out(check_in_now(b), b.room)
    if state == BookingStatus.CANCELLED:
        b.cancel(NOW)
    assert b.status == state
    return b


def test_pending_payment_transisi_valid() -> None:
    b = make(BookingStatus.PENDING_PAYMENT)
    b.confirm("VERIFIED")
    assert b.status == BookingStatus.CONFIRMED
    b2 = make(BookingStatus.PENDING_PAYMENT)
    b2.cancel(NOW)
    assert b2.status == BookingStatus.CANCELLED


def test_pending_payment_menolak_konfirmasi_tanpa_verifikasi() -> None:
    b = make(BookingStatus.PENDING_PAYMENT)
    with pytest.raises(BusinessRuleViolation, match="belum terverifikasi"):
        b.confirm("PENDING_VERIFICATION")
    assert b.status == BookingStatus.PENDING_PAYMENT


@pytest.mark.parametrize("status", [s for s in BookingStatus if s != BookingStatus.PENDING_PAYMENT])
def test_hanya_pending_payment_yang_bisa_dikonfirmasi(status: BookingStatus) -> None:
    b = make(status)
    with pytest.raises(BusinessRuleViolation):
        b.confirm("VERIFIED")


def test_confirmed_check_in_membutuhkan_tanggal_dan_kamar_bersih() -> None:
    b = make(BookingStatus.CONFIRMED)
    with pytest.raises(BusinessRuleViolation, match="Belum saatnya"):
        b.check_in(NOW, b.room)
    at_check_in = b.check_in_date
    b.room.set_maintenance()
    with pytest.raises(BusinessRuleViolation, match="belum bersih"):
        b.check_in(
            NOW.replace(year=at_check_in.year, month=at_check_in.month, day=at_check_in.day),
            b.room,
        )
    b.room.mark_clean()
    b.check_in(check_in_now(b), b.room)
    assert b.status == BookingStatus.CHECKED_IN and b.checked_in_at is not None


def test_pembatalan_confirmed_hanya_sebelum_check_in() -> None:
    b = make(BookingStatus.CONFIRMED)
    b.cancel(NOW)
    assert b.status == BookingStatus.CANCELLED
    late = booking(room(number="202"))
    late.confirm("VERIFIED")
    late.check_in_date = TODAY
    with pytest.raises(BusinessRuleViolation, match="sebelum tanggal check-in"):
        late.cancel(NOW)


def test_pembatalan_pending_payment_juga_mematuhi_h_minus_satu() -> None:
    tepat_h_minus_satu = booking()
    tepat_h_minus_satu.check_in_date = TODAY + timedelta(days=1)
    tepat_h_minus_satu.cancel(NOW)
    assert tepat_h_minus_satu.status == BookingStatus.CANCELLED

    hari_check_in = booking()
    hari_check_in.check_in_date = TODAY
    with pytest.raises(BusinessRuleViolation, match="sebelum tanggal check-in"):
        hari_check_in.cancel(NOW)
    assert hari_check_in.status == BookingStatus.PENDING_PAYMENT


def test_check_out_membuat_kamar_dirty_dan_final() -> None:
    b = make(BookingStatus.CHECKED_IN)
    b.check_out(NOW, b.room)
    assert b.status == BookingStatus.CHECKED_OUT
    assert b.room.status == RoomStatus.DIRTY
    assert b.checked_out_at is not None
    with pytest.raises(BusinessRuleViolation):
        b.cancel(NOW)
    with pytest.raises(BusinessRuleViolation):
        b.check_out(NOW, b.room)


def test_cancelled_final() -> None:
    b = make(BookingStatus.CANCELLED)
    for action in (
        lambda: b.cancel(NOW),
        lambda: b.confirm("VERIFIED"),
        lambda: b.check_out(NOW, b.room),
    ):
        with pytest.raises(BusinessRuleViolation):
            action()


def test_review_hanya_setelah_check_out_dan_satu_kali() -> None:
    for status in (BookingStatus.PENDING_PAYMENT, BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN):
        assert make(status).may_review(False)[0] is False
    b = make(BookingStatus.CHECKED_OUT)
    assert b.may_review(False)[0] is True
    assert b.may_review(True)[0] is False
    assert make(BookingStatus.CANCELLED).may_review(False)[0] is False


def test_semua_state_dapat_disubstitusikan(lsp_state) -> None:
    """LSP: semua state merespons seluruh permisi tanpa TypeError."""
    b = booking()
    assert isinstance(lsp_state.can_cancel(b, TODAY), tuple)
    assert isinstance(lsp_state.can_confirm(b, "UNPAID"), tuple)
    assert isinstance(lsp_state.can_check_in(b, TODAY, b.room), tuple)
    assert isinstance(lsp_state.can_check_out(b), tuple)
    assert isinstance(lsp_state.can_review(b, False), tuple)
    assert isinstance(lsp_state.can_receive_payment(b), tuple)
    assert state_for(lsp_state.code) is lsp_state
    assert len(ALL_STATES) == 5
