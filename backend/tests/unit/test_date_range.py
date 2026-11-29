from dataclasses import FrozenInstanceError
from datetime import date

import pytest

from app.core.exceptions import ValidationError
from app.domain.value_objects.date_range import DateRange
from app.domain.value_objects.email import Email
from app.domain.value_objects.money import Money
from app.domain.value_objects.rating import Rating
from decimal import Decimal


def test_br01_check_out_harus_setelah_check_in() -> None:
    with pytest.raises(ValidationError, match="check-out"):
        DateRange(date(2026, 12, 2), date(2026, 12, 2))
    with pytest.raises(ValidationError):
        DateRange(date(2026, 12, 3), date(2026, 12, 2))


def test_nights_dan_interval_setengah_terbuka() -> None:
    a = DateRange(date(2026, 12, 1), date(2026, 12, 3))
    b = DateRange(date(2026, 12, 3), date(2026, 12, 5))
    assert a.nights == 2
    assert not a.overlaps(b)
    assert not b.overlaps(a)
    assert DateRange(date(2026, 12, 2), date(2026, 12, 4)).overlaps(a)
    assert a.contains(date(2026, 12, 2)) and not a.contains(date(2026, 12, 3))


def test_value_objects_immutable_dan_tervalidasi() -> None:
    money = Money(Decimal("123.456"))
    assert str(money.amount) == "123.46"
    with pytest.raises(FrozenInstanceError):
        money.amount = Decimal("1")  # type: ignore[misc]
    with pytest.raises(ValidationError):
        Rating(6)
    with pytest.raises(ValidationError):
        Rating(0)
    assert Email("  Tamu@Contoh.COM ").value == "tamu@contoh.com"
    with pytest.raises(ValidationError):
        Email("bukan-email")
