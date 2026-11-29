"""Review milik satu Booking (maksimal satu)."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.domain.entities.base import Entity
from app.domain.entities.user import Guest
from app.domain.value_objects.rating import Rating


class Review(Entity):
    __tablename__ = "reviews"

    booking_id: Mapped[int] = mapped_column(
        ForeignKey("bookings.id"), nullable=False, unique=True, index=True
    )
    guest_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    rating: Mapped[int] = mapped_column(nullable=False)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    booking: Mapped[Booking] = relationship(back_populates="review", lazy="joined")
    guest: Mapped[Guest] = relationship(lazy="joined")

    @classmethod
    def create(
        cls, *, booking: Booking, guest: Guest, rating: Rating, comment: str | None, now: datetime
    ) -> Review:
        return cls(
            booking=booking,
            booking_id=booking.id,
            guest=guest,
            guest_id=guest.id,
            rating=rating.value,
            comment=comment.strip() if comment else None,
            created_at=now,
        )


from app.domain.entities.booking import Booking  # noqa: E402
