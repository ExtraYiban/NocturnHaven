from __future__ import annotations

from sqlalchemy import select

from app.domain.entities.review import Review
from app.domain.ports.repositories import IReviewRepository
from app.infrastructure.repositories.base import SqlAlchemyRepository


class SqlAlchemyReviewRepository(SqlAlchemyRepository[Review], IReviewRepository):
    model = Review

    def add(self, review: Review) -> Review:
        return super().add(review)

    def get_by_booking(self, booking_id: int) -> Review | None:
        return self.session.scalar(select(Review).where(Review.booking_id == booking_id))
