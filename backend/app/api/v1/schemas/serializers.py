"""Fungsi serialisasi eksplisit: entitas domain -> skema respons (tanpa password)."""

from __future__ import annotations

from datetime import date

from sqlalchemy import inspect

from app.api.v1.schemas.auth import (
    BookingActionOut,
    BookingOut,
    PaymentBookingOut,
    PaymentOut,
    PaymentProofOut,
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
from app.core.config import Settings
from app.domain.entities.user import User
from app.domain.payment_methods.registry import all_instructions, instructions_for
from app.domain.value_objects.enums import PaymentMethodCode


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


def _loaded(instance: object, attribute: str) -> bool:
    """Hindari lazy load setelah UoW menutup session."""
    return attribute not in inspect(instance).unloaded


def _proof_mime(stored_name: str | None) -> str | None:
    if not stored_name:
        return None
    suffix = stored_name.rsplit(".", 1)[-1].lower()
    return {
        "jpg": "image/jpeg",
        "jpeg": "image/jpeg",
        "png": "image/png",
        "pdf": "application/pdf",
    }.get(suffix)


def payment_out(
    payment: Payment, settings: Settings | None = None, booking: Booking | None = None
) -> PaymentOut:
    instructions = ""
    if settings and payment.method_code != PaymentMethodCode.UNSET:
        instructions = instructions_for(payment.method_code, settings)
    source = booking or (payment.booking if _loaded(payment, "booking") else None)
    summary = None
    if source and _loaded(source, "guest") and _loaded(source, "room"):
        summary = PaymentBookingOut(
            id=source.id,
            guest_name=source.guest.name,
            room_number=source.room.room_number,
            check_in_date=source.check_in_date,
            check_out_date=source.check_out_date,
            status=source.status.value,
            total_amount=source.total_amount,
        )
    return PaymentOut(
        id=payment.id,
        booking_id=payment.booking_id,
        amount=payment.amount,
        method=payment.method_code.value,
        method_label=payment.method_label,
        status=payment.status.value,
        proof_available=bool(payment.proof),
        proof_mime=_proof_mime(payment.proof),
        verified_at=payment.verified_at,
        instructions=instructions,
        booking_summary=summary,
        rejection_reason=payment.rejection_reason,
        proofs=[
            PaymentProofOut(
                id=proof.id,
                original_name=proof.original_name,
                mime_type=proof.mime_type,
                uploaded_at=proof.uploaded_at,
            )
            for proof in (payment.proofs if _loaded(payment, "proofs") else [])
        ],
    )


def review_out(review: Review) -> ReviewOut:
    return ReviewOut(
        id=review.id,
        booking_id=review.booking_id,
        rating=review.rating,
        comment=review.comment,
        created_at=review.created_at,
    )


def booking_out(booking: Booking, today: date, settings: Settings | None = None) -> BookingOut:
    check_in_ok, check_in_reason = booking.may_check_in(today, booking.room)
    cancel_ok, cancel_reason = booking.may_cancel(today)
    check_out_ok, check_out_reason = booking.may_check_out()
    review_ok, review_reason = booking.may_review(booking.review is not None)
    payment_ok, payment_reason = booking.may_receive_payment()
    guest = booking.guest if _loaded(booking, "guest") else None
    return BookingOut(
        id=booking.id,
        guest_id=booking.guest_id,
        guest_name=guest.name if guest else "",
        guest_email=guest.email if guest else "",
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
        payment_instructions=all_instructions(settings) if settings else {},
        actions={
            "cancel": BookingActionOut(allowed=cancel_ok, reason=cancel_reason),
            "check_in": BookingActionOut(allowed=check_in_ok, reason=check_in_reason),
            "check_out": BookingActionOut(allowed=check_out_ok, reason=check_out_reason),
            "review": BookingActionOut(allowed=review_ok, reason=review_reason),
            "payment": BookingActionOut(allowed=payment_ok, reason=payment_reason),
        },
        payment=payment_out(booking.payment, settings, booking) if booking.payment else None,
        review=review_out(booking.review) if booking.review else None,
    )
