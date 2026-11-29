"""Fungsi serialisasi eksplisit: entitas domain -> skema respons (tanpa password)."""

from __future__ import annotations

from datetime import date

from app.api.v1.schemas.auth import (
    BookingActionOut,
    BookingOut,
    PaymentOut,
    ReviewOut,
    RoomOut,
    RoomSummaryOut,
    RoomTypeOut,
    UserOut,
)
from app.domain.entities.booking import Booking
from app.domain.entities.payment import Payment
from app.domain.entities.review import Review
from app.domain.entities.room import Room
from app.domain.entities.room_type import RoomType
from app.domain.entities.user import User


def user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        phone=user.phone,
        role=user.role.value,
        status=user.status.value,
        created_at=user.created_at,
    )


def room_type_out(room_type: RoomType) -> RoomTypeOut:
    return RoomTypeOut(
        id=room_type.id,
        name=room_type.name,
        description=room_type.description,
        capacity=room_type.capacity,
        price_per_night=room_type.price_per_night,
        currency="IDR",
    )


def room_summary_out(room: Room) -> RoomSummaryOut:
    return RoomSummaryOut(
        id=room.id,
        room_number=room.room_number,
        room_type_id=room.room_type_id,
        room_type_name=room.room_type.name,
        capacity=room.room_type.capacity,
        price_per_night=room.room_type.price_per_night,
        status=room.status.value,
    )


def room_out(room: Room) -> RoomOut:
    return RoomOut(**room_summary_out(room).model_dump(), room_type=room_type_out(room.room_type))


def payment_out(payment: Payment) -> PaymentOut:
    return PaymentOut(
        id=payment.id,
        booking_id=payment.booking_id,
        amount=payment.amount,
        method=payment.method_code.value,
        method_label=payment.method_label,
        status=payment.status.value,
        proof_available=bool(payment.proof),
        verified_at=payment.verified_at,
    )


def review_out(review: Review) -> ReviewOut:
    return ReviewOut(
        id=review.id,
        booking_id=review.booking_id,
        rating=review.rating,
        comment=review.comment,
        created_at=review.created_at,
    )


def booking_out(booking: Booking, today: date) -> BookingOut:
    check_in_ok, check_in_reason = booking.may_check_in(today, booking.room)
    cancel_ok, cancel_reason = booking.may_cancel(today)
    check_out_ok, check_out_reason = booking.may_check_out()
    review_ok, review_reason = booking.may_review(booking.review is not None)
    payment_ok, payment_reason = booking.may_receive_payment()
    return BookingOut(
        id=booking.id,
        guest_id=booking.guest_id,
        room=room_summary_out(booking.room),
        check_in_date=booking.check_in_date,
        check_out_date=booking.check_out_date,
        guest_count=booking.guest_count,
        nights=booking.date_range.nights,
        status=booking.status.value,
        status_label=booking.status_label,
        total_amount=booking.total_amount,
        currency="IDR",
        created_at=booking.created_at,
        checked_in_at=booking.checked_in_at,
        checked_out_at=booking.checked_out_at,
        actions={
            "cancel": BookingActionOut(allowed=cancel_ok, reason=cancel_reason),
            "check_in": BookingActionOut(allowed=check_in_ok, reason=check_in_reason),
            "check_out": BookingActionOut(allowed=check_out_ok, reason=check_out_reason),
            "review": BookingActionOut(allowed=review_ok, reason=review_reason),
            "payment": BookingActionOut(allowed=payment_ok, reason=payment_reason),
        },
        payment=payment_out(booking.payment) if booking.payment else None,
        review=review_out(booking.review) if booking.review else None,
    )
