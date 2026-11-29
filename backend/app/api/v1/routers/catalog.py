from __future__ import annotations

from datetime import date

from fastapi import APIRouter, status, Query

from app.api.v1.deps import AdminUser, CatalogServiceDep
from app.api.v1.schemas.auth import (
    MessageOut,
    RoomCreateRequest,
    RoomOut,
    RoomTypeCreateRequest,
    RoomTypeOut,
)
from app.api.v1.schemas.serializers import room_out, room_type_out

router = APIRouter(prefix="", tags=["Katalog"])


@router.get("/room-types", response_model=list[RoomTypeOut])
def list_room_types(service: CatalogServiceDep) -> list[RoomTypeOut]:
    return [room_type_out(item) for item in service.list_room_types()]


@router.get("/rooms", response_model=list[RoomOut])
def list_rooms(service: CatalogServiceDep) -> list[RoomOut]:
    return [room_out(item) for item in service.list_rooms()]


@router.get("/availability", response_model=list[RoomOut])
def availability(
    service: CatalogServiceDep,
    check_in: date = Query(...),
    check_out: date = Query(...),
    guests: int = Query(..., ge=1),
) -> list[RoomOut]:
    rooms = service.availability(check_in=check_in, check_out=check_out, guests=guests)
    return [room_out(item) for item in rooms]


@router.post("/admin/room-types", response_model=RoomTypeOut, status_code=status.HTTP_201_CREATED)
def create_room_type(
    request: RoomTypeCreateRequest, service: CatalogServiceDep, _: AdminUser
) -> RoomTypeOut:
    return room_type_out(
        service.create_room_type(
            name=request.name,
            description=request.description,
            capacity=request.capacity,
            price_per_night=request.price_per_night,
        )
    )


@router.put("/admin/room-types/{room_type_id}", response_model=RoomTypeOut)
def update_room_type(
    room_type_id: int, request: RoomTypeCreateRequest, service: CatalogServiceDep, _: AdminUser
) -> RoomTypeOut:
    return room_type_out(
        service.update_room_type(
            room_type_id,
            name=request.name,
            description=request.description,
            capacity=request.capacity,
            price_per_night=request.price_per_night,
        )
    )


@router.delete("/admin/room-types/{room_type_id}", response_model=MessageOut)
def delete_room_type(
    room_type_id: int, service: CatalogServiceDep, _: AdminUser
) -> MessageOut:
    service.delete_room_type(room_type_id)
    return MessageOut(message="Tipe kamar berhasil dihapus.")


@router.get("/admin/rooms", response_model=list[RoomOut])
def admin_list_rooms(service: CatalogServiceDep, _: AdminUser) -> list[RoomOut]:
    return [room_out(item) for item in service.list_rooms()]


@router.post("/admin/rooms", response_model=RoomOut, status_code=status.HTTP_201_CREATED)
def create_room(
    request: RoomCreateRequest, service: CatalogServiceDep, _: AdminUser
) -> RoomOut:
    from app.domain.value_objects.enums import RoomStatus

    return room_out(
        service.create_room(
            room_number=request.room_number,
            room_type_id=request.room_type_id,
            status=RoomStatus(request.status),
        )
    )


@router.put("/admin/rooms/{room_id}", response_model=RoomOut)
def update_room(
    room_id: int, request: RoomCreateRequest, service: CatalogServiceDep, _: AdminUser
) -> RoomOut:
    from app.domain.value_objects.enums import RoomStatus

    return room_out(
        service.update_room(
            room_id,
            room_number=request.room_number,
            room_type_id=request.room_type_id,
            status=RoomStatus(request.status),
        )
    )


@router.delete("/admin/rooms/{room_id}", response_model=MessageOut)
def delete_room(room_id: int, service: CatalogServiceDep, _: AdminUser) -> MessageOut:
    service.delete_room(room_id)
    return MessageOut(message="Kamar berhasil dihapus.")
