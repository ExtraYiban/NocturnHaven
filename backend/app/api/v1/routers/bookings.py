from __future__ import annotations

from fastapi import APIRouter, File, Form, UploadFile, status

from app.api.v1.deps import (
    BookingServiceDep,
    ContainerDep,
    CurrentUser,
    GuestUser,
    Pagination,
    PaymentServiceDep,
    ReviewServiceDep,
)
from app.api.v1.schemas.auth import (
    BookingCreateRequest,
    BookingOut,
    PaymentOut,
    ReviewCreateRequest,
    ReviewOut,
)
from app.api.v1.schemas.common import Page, page_of
from app.api.v1.schemas.serializers import booking_out, payment_out, review_out
from app.application.services.payments import MAX_PROOF_BYTES
from app.domain.value_objects.enums import BookingStatus, PaymentMethodCode, Role

router = APIRouter(prefix="/bookings", tags=["Booking"])


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_booking(
    request: BookingCreateRequest,
    service: BookingServiceDep,
    container: ContainerDep,
    user: GuestUser,
) -> BookingOut:
    booking = service.create(
        guest_id=user.id,
        room_id=request.room_id,
        check_in=request.check_in_date,
        check_out=request.check_out_date,
        guest_count=request.guest_count,
    )
    return booking_out(booking, container.clock.today(), container.settings)


@router.get("/{booking_id}", response_model=BookingOut)
def get_booking(
    booking_id: int,
    service: BookingServiceDep,
    container: ContainerDep,
    user: CurrentUser,
) -> BookingOut:
    if user.role == Role.ADMIN:
        booking = service.get_any(booking_id)
    else:
        booking = service.get_for_guest(booking_id, user.id)
    return booking_out(booking, container.clock.today(), container.settings)


@router.get("", response_model=Page[BookingOut])
def list_bookings(
    pagination: Pagination,
    service: BookingServiceDep,
    container: ContainerDep,
    user: GuestUser,
    status_filter: BookingStatus | None = None,
    status: BookingStatus | None = None,
) -> Page[BookingOut]:
    page, page_size = pagination
    bookings, total = service.list_for_guest(user.id, status_filter or status, page, page_size)
    return page_of(
        [booking_out(b, container.clock.today(), container.settings) for b in bookings], page, page_size, total
    )


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int, service: BookingServiceDep, container: ContainerDep, user: GuestUser
) -> BookingOut:
    return booking_out(service.cancel(booking_id, user.id), container.clock.today(), container.settings)


@router.post("/{booking_id}/payment", response_model=PaymentOut)
def submit_payment(
    booking_id: int,
    service: PaymentServiceDep,
    container: ContainerDep,
    user: GuestUser,
    method: PaymentMethodCode = Form(...),
    proof: UploadFile | None = File(default=None),
) -> PaymentOut:
    # Batasi pembacaan di memori agar upload raksasa tidak menghabiskan RAM worker.
    content = proof.file.read(MAX_PROOF_BYTES + 1) if proof else None
    content_type = proof.content_type if proof else None
    filename = proof.filename if proof else None
    payment = service.submit(
        booking_id=booking_id,
        guest_id=user.id,
        method_code=method,
        content=content,
        content_type=content_type,
        filename=filename,
    )
    return payment_out(payment, container.settings)


@router.post(
    "/{booking_id}/review", response_model=ReviewOut, status_code=status.HTTP_201_CREATED
)
def create_review(
    booking_id: int,
    request: ReviewCreateRequest,
    service: ReviewServiceDep,
    user: GuestUser,
) -> ReviewOut:
    return review_out(
        service.create(
            booking_id=booking_id,
            guest_id=user.id,
            rating=request.rating,
            comment=request.comment,
        )
    )
