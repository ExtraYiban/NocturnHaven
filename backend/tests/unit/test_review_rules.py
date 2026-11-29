"""BR-11 dan NFR-SEC-03 untuk Review (penomoran SRS 3.0)."""

from __future__ import annotations

import pytest

from app.core.exceptions import BusinessRuleViolation, PermissionDeniedError
from app.domain.entities.user import Guest
from app.domain.rules.review_rules import (
    BookingCheckedOutRule,
    ReviewContext,
    ReviewOwnerRule,
    ReviewValidator,
    SingleReviewRule,
)
from app.domain.value_objects.rating import Rating
from tests.unit.factories import NOW, booking, check_in_now, guest, review


def checked_out():
    b = booking()
    b.confirm("VERIFIED")
    b.check_in(check_in_now(b), b.room)
    b.check_out(check_in_now(b), b.room)
    return b


def test_br11_review_hanya_setelah_check_out() -> None:
    b = booking()
    ctx = ReviewContext(b, b.guest, Rating(5), False)
    with pytest.raises(BusinessRuleViolation, match="check-out"):
        BookingCheckedOutRule().check(ctx)
    BookingCheckedOutRule().check(ReviewContext(checked_out(), guest(), Rating(4), False))


def test_br11_satu_booking_satu_review() -> None:
    b = checked_out()
    ctx = ReviewContext(b, b.guest, Rating(5), True)
    with pytest.raises(BusinessRuleViolation, match="satu ulasan"):
        SingleReviewRule().check(ctx)


def test_nfr_sec03_hanya_pemilik() -> None:
    b = checked_out()
    other = Guest.register(
        name="Tamu Lain", email="lain@uji.test", phone=None, password_hash="x", now=NOW
    )
    other.id = 101
    with pytest.raises(PermissionDeniedError):
        ReviewOwnerRule().check(ReviewContext(b, other, Rating(5), False))


def test_review_validator_menjalankan_ratalan() -> None:
    b = checked_out()
    validator = ReviewValidator([BookingCheckedOutRule(), SingleReviewRule(), ReviewOwnerRule()])
    ctx = ReviewContext(b, b.guest, Rating(5), False)
    assert validator.validate(ctx) is None
    review(b)  # konstruksi entity review valid
    with pytest.raises(BusinessRuleViolation):
        validator.validate(ReviewContext(b, b.guest, Rating(5), True))


def test_rating_satu_sampai_lima() -> None:
    for value in range(1, 6):
        assert Rating(value).value == value
