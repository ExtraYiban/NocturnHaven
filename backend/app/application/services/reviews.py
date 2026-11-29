"""FR-REVIEW-01: satu ulasan untuk Booking CHECKED_OUT milik Guest."""

from __future__ import annotations

from collections.abc import Callable

from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.domain.entities.review import Review
from app.domain.entities.user import User
from app.domain.ports.services import Clock, UnitOfWork
from app.domain.rules.review_rules import (
    BookingCheckedOutRule,
    ReviewContext,
    ReviewOwnerRule,
    ReviewValidator,
    SingleReviewRule,
)
from app.domain.value_objects.enums import Role
from app.domain.value_objects.rating import Rating


class ReviewService:
    def __init__(self, uow_factory: Callable[[], UnitOfWork], clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._clock = clock
        self._validator = ReviewValidator(
            [BookingCheckedOutRule(), SingleReviewRule(), ReviewOwnerRule()]
        )

    def create(
        self, *, booking_id: int, guest_id: int, rating: int, comment: str | None
    ) -> Review:
        with self._uow_factory() as uow:
            booking = uow.bookings.get_with_owner(booking_id, guest_id)
            if booking is None:
                raise NotFoundError("Booking tidak ditemukan")
            guest = uow.users.get(guest_id)
            if guest is None or guest.role != Role.GUEST:
                raise PermissionDeniedError("Ulasan hanya dapat dibuat oleh Guest")
            value = Rating(rating)
            self._validator.validate(
                ReviewContext(booking, guest, value, uow.reviews.get_by_booking(booking_id) is not None)
            )
            review = Review.create(
                booking=booking, guest=guest, rating=value, comment=comment, now=self._clock.now()
            )
            return uow.reviews.add(review)
