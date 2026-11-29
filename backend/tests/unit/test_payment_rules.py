"""Transisi Payment, BR-06, dan aturan metode bayar."""

from __future__ import annotations

from decimal import Decimal

import pytest

from app.core.exceptions import BusinessRuleViolation
from app.domain.payment_methods.registry import METHODS, method_for
from app.domain.value_objects.enums import (
    BookingStatus,
    PaymentMethodCode,
    PaymentStatus,
)
from tests.unit.factories import NOW, admin, booking, payment, room


def submitted(cash: bool = False):
    p = payment()
    method = method_for(PaymentMethodCode.CASH if cash else PaymentMethodCode.BANK_TRANSFER)
    p.submit(method, None if cash else "bukti-transfer.pdf")
    return p


def test_bukti_wajib_untuk_transfer_dan_ewallet() -> None:
    p = payment()
    with pytest.raises(BusinessRuleViolation, match="Bukti"):
        p.submit(method_for(PaymentMethodCode.BANK_TRANSFER), None)
    with pytest.raises(BusinessRuleViolation, match="Bukti"):
        p.submit(method_for(PaymentMethodCode.EWALLET), "")
    assert p.status == PaymentStatus.UNPAID


def test_cash_tidak_membutuhkan_bukti() -> None:
    p = submitted(cash=True)
    assert p.status == PaymentStatus.PENDING_VERIFICATION
    assert p.method_code == PaymentMethodCode.CASH and p.proof is None


def test_submit_ulang_setelah_ditolak() -> None:
    p = submitted()
    p.reject(admin(), NOW)
    assert p.status == PaymentStatus.REJECTED and p.booking.status == BookingStatus.PENDING_PAYMENT
    p.submit(method_for(PaymentMethodCode.BANK_TRANSFER), "bukti-baru.pdf")
    assert p.status == PaymentStatus.PENDING_VERIFICATION
    with pytest.raises(BusinessRuleViolation):
        p.submit(method_for(PaymentMethodCode.BANK_TRANSFER), "bukti-lain.pdf")


def test_verifikasi_mengonfirmasi_booking_dalam_satu_entitas() -> None:
    p = submitted()
    p.verify(admin(), NOW)
    assert p.status == PaymentStatus.VERIFIED
    assert p.verified_at == NOW and p.verified_by == 999
    assert p.booking.status == BookingStatus.CONFIRMED


def test_penolakan_tidak_mengonfirmasi_booking() -> None:
    p = submitted()
    p.reject(admin(), NOW)
    assert p.status == PaymentStatus.REJECTED
    assert p.booking.status == BookingStatus.PENDING_PAYMENT
    with pytest.raises(BusinessRuleViolation):
        p.verify(admin(), NOW)


def test_verifikasi_ditolak_jika_booking_dibatalkan() -> None:
    p = submitted()
    p.booking.cancel(NOW)
    with pytest.raises(BusinessRuleViolation, match="tidak lagi menunggu"):
        p.verify(admin(), NOW)


def test_metode_pembayaran_polimorfik() -> None:
    assert METHODS[PaymentMethodCode.BANK_TRANSFER].requires_proof is True
    assert METHODS[PaymentMethodCode.EWALLET].requires_proof is True
    assert METHODS[PaymentMethodCode.CASH].requires_proof is False
    for method in METHODS.values():
        text = method.instructions(
            bank_name="Bank Mandiri", bank_account="123", ewallet_name="GoPay", ewallet_number="081"
        )
        assert isinstance(text, str) and len(text) > 10
        assert method.label


def test_payment_create_mengikuti_br05() -> None:
    b = booking(r=room(number="203"))
    from app.domain.entities.payment import Payment

    p = Payment.create(booking=b, amount=b.total_amount)
    assert p.status == PaymentStatus.UNPAID
    assert p.method_code == PaymentMethodCode.UNSET
    assert p.amount == b.total_amount
