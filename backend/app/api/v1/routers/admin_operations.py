from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.deps import (
    AdminUser,
    BookingServiceDep,
    ContainerDep,
    Pagination,
)
from app.api.v1.schemas.auth import BookingOut
from app.api.v1.schemas.common import Page, page_of
from app.api.v1.schemas.serializers import booking_out
from app.domain.value_objects.enums import BookingStatus

router = APIRouter(prefix="/admin", tags=["Admin - Operasional"])


@router.get("/bookings", response_model=Page[BookingOut])
def list_all_bookings(
    pagination: Pagination,
    service: BookingServiceDep,
    container: ContainerDep,
    _: AdminUser,
    status: BookingStatus | None = None,
    search: str | None = None,
) -> Page[BookingOut]:
    page, page_size = pagination
    bookings, total = service.list_all(status, search, page, page_size)
    return page_of(
        [booking_out(b, container.clock.today(), container.settings) for b in bookings], page, page_size, total
    )


@router.get("/bookings/needing-action", response_model=list[BookingOut])
def list_needing_action(
    service: BookingServiceDep,
    container: ContainerDep,
    _: AdminUser,
) -> list[BookingOut]:
    return [
        booking_out(b, container.clock.today(), container.settings)
        for b in service.list_needing_action()
    ]


@router.post("/bookings/{booking_id}/check-in", response_model=BookingOut)
def check_in(
    booking_id: int, service: BookingServiceDep, container: ContainerDep, _: AdminUser
) -> BookingOut:
    return booking_out(service.check_in(booking_id), container.clock.today(), container.settings)


@router.post("/bookings/{booking_id}/check-out", response_model=BookingOut)
def check_out(
    booking_id: int, service: BookingServiceDep, container: ContainerDep, _: AdminUser
) -> BookingOut:
    return booking_out(service.check_out(booking_id), container.clock.today(), container.settings)
