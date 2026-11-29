"""BR-01..BR-04 dijalankan lewat daftar aturan yang diinjeksi."""

from __future__ import annotations

from datetime import date

import pytest

from app.core.exceptions import BusinessRuleViolation
from app.domain.rules.booking_rules import (
    BookingContext,
    BookingValidator,
    CheckOutAfterCheckInRule,
    GuestCapacityRule,
    NoOverlapRule,
    RoomNotInMaintenanceRule,
)
from app.domain.value_objects.date_range import DateRange
from tests.unit.factories import TODAY, date_range, room


def context(**overrides) -> BookingContext:
    values = {
        "date_range": date_range(),
        "guest_count": 2,
        "room": room(),
        "existing_ranges": (),
        "today": TODAY,
    }
    values.update(overrides)
    return BookingContext(**values)


def test_br01_aturan_ditolak() -> None:
    # DateRange menolak lebih awal; aturan juga menolak range buatan dengan nights < 1.
    invalid = DateRange.__new__(DateRange)
    object.__setattr__(invalid, "check_in", TODAY)
    object.__setattr__(invalid, "check_out", TODAY)
    with pytest.raises(BusinessRuleViolation, match="check-out"):
        CheckOutAfterCheckInRule().check(context(date_range=invalid))


def test_br01_valid() -> None:
    CheckOutAfterCheckInRule().check(context())


def test_br02_kapasitas() -> None:
    GuestCapacityRule().check(context(guest_count=4))
    with pytest.raises(BusinessRuleViolation, match="kapasitas"):
        GuestCapacityRule().check(context(guest_count=5))
    with pytest.raises(BusinessRuleViolation, match="kapasitas"):
        GuestCapacityRule().check(context(guest_count=0))


def test_br03_maintenance() -> None:
    r = room()
    RoomNotInMaintenanceRule().check(context(room=r))
    r.set_maintenance()
    with pytest.raises(BusinessRuleViolation, match="perawatan"):
        RoomNotInMaintenanceRule().check(context(room=r))


def test_br04_tumpang_tindih_setengah_terbuka() -> None:
    a = DateRange(date(2026, 12, 1), date(2026, 12, 3))
    touching = DateRange(date(2026, 12, 3), date(2026, 12, 5))
    overlapping = DateRange(date(2026, 12, 2), date(2026, 12, 4))
    rule = NoOverlapRule()
    rule.check(context(date_range=a, existing_ranges=(touching,)))
    with pytest.raises(BusinessRuleViolation, match="sudah dipesan"):
        rule.check(context(date_range=a, existing_ranges=(overlapping,)))


def test_validator_menjalankan_semua_aturan_yang_diinjeksi() -> None:
    validator = BookingValidator(
        [
            CheckOutAfterCheckInRule(),
            GuestCapacityRule(),
            RoomNotInMaintenanceRule(),
            NoOverlapRule(),
        ]
    )
    validator.validate(context())
    with pytest.raises(BusinessRuleViolation):
        validator.validate(context(guest_count=99))


def test_lsp_rule_dapat_disubstitusikan(lsp_rule) -> None:
    # Kontrak: setiap rule menerima BookingContext yang sama dan mengembalikan None bila valid.
    assert lsp_rule.check(context()) is None
    assert lsp_rule.code
    assert lsp_rule.__class__.__name__
