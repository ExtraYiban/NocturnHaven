from __future__ import annotations

from datetime import date
from decimal import Decimal

from sqlalchemy import func, select

from app.domain.entities.booking import Booking
from app.domain.entities.payment import Payment
from app.domain.ports.repositories import IPaymentRepository
from app.domain.value_objects.enums import BookingStatus, PaymentStatus
from app.infrastructure.repositories.base import SqlAlchemyRepository


class SqlAlchemyPaymentRepository(SqlAlchemyRepository[Payment], IPaymentRepository):
    model = Payment

    def add(self, payment: Payment) -> Payment:
        return super().add(payment)

    def get(self, payment_id: int) -> Payment | None:
        return super().get(payment_id)

    def get_by_booking(self, booking_id: int) -> Payment | None:
        return self.session.scalar(select(Payment).where(Payment.booking_id == booking_id))

    def list_queue(
        self, status: PaymentStatus | None, page: int, page_size: int
    ) -> tuple[list[Payment], int]:
        conditions = [Booking._status != BookingStatus.CANCELLED.value]
        if status is not None:
            conditions.append(Payment._status == status.value)
        base = (
            select(Payment)
            .join(Booking, Payment.booking_id == Booking.id)
            .where(*conditions)
        )
        count = (
            select(func.count())
            .select_from(Payment)
            .join(Booking, Payment.booking_id == Booking.id)
            .where(*conditions)
        )
        total = self.session.scalar(count) or 0
        rows = self.session.scalars(
            base.order_by(Payment.id.asc()).limit(page_size).offset((page - 1) * page_size)
        ).all()
        return list(rows), total

    def verified_totals(self) -> tuple[int, Decimal]:
        count, total = self.session.execute(
            select(func.count(Payment.id), func.coalesce(func.sum(Payment.amount), 0))
            .join(Booking, Payment.booking_id == Booking.id)
            .where(
                Payment._status == PaymentStatus.VERIFIED.value,
                Booking._status != BookingStatus.CANCELLED.value,
            )
        ).one()
        return int(count), Decimal(str(total))

    def daily_verified_totals(self, start: date, end: date) -> dict[date, Decimal]:
        rows = self.session.execute(
            select(func.date(Payment.verified_at), func.coalesce(func.sum(Payment.amount), 0))
            .where(
                Payment._status == PaymentStatus.VERIFIED.value,
                func.date(Payment.verified_at) >= start,
                func.date(Payment.verified_at) < end,
            )
            .group_by(func.date(Payment.verified_at))
        ).all()
        return {day: Decimal(str(total)) for day, total in rows}
