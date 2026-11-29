"""BR-11 dan NFR-SEC-03 untuk Review (penomoran SRS 3.0)."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import TYPE_CHECKING, ClassVar, Sequence

from app.core.exceptions import BusinessRuleViolation, PermissionDeniedError
from app.domain.entities.booking import Booking
from app.domain.value_objects.rating import Rating

if TYPE_CHECKING:
    from app.domain.entities.user import Guest


@dataclass(frozen=True, slots=True)
class ReviewContext:
    booking: Booking
    guest: Guest
    rating: Rating
    has_review: bool


class ReviewRule(ABC):
    code: ClassVar[str]

    @abstractmethod
    def check(self, ctx: ReviewContext) -> None:
        """Lempar error domain jika review tidak diperbolehkan."""


class BookingCheckedOutRule(ReviewRule):
    """BR-11: ulasan hanya setelah check-out."""

    code: ClassVar[str] = "BR-11"

    def check(self, ctx: ReviewContext) -> None:
        ok, reason = ctx.booking.may_review(ctx.has_review)
        if not ok:
            raise BusinessRuleViolation(reason)


class SingleReviewRule(ReviewRule):
    """BR-11: satu booking hanya satu ulasan."""

    code: ClassVar[str] = "BR-11"

    def check(self, ctx: ReviewContext) -> None:
        if ctx.has_review:
            raise BusinessRuleViolation("Satu booking hanya dapat memiliki satu ulasan")


class ReviewOwnerRule(ReviewRule):
    """NFR-SEC-03: hanya Guest pemilik Booking."""

    code: ClassVar[str] = "NFR-SEC-03"

    def check(self, ctx: ReviewContext) -> None:
        if ctx.booking.guest_id != ctx.guest.id:
            raise PermissionDeniedError("Anda tidak dapat memberi ulasan pada booking ini")


class ReviewValidator:
    def __init__(self, rules: Sequence[ReviewRule]) -> None:
        self._rules = tuple(rules)

    def validate(self, ctx: ReviewContext) -> None:
        for rule in self._rules:
            rule.check(ctx)
