from __future__ import annotations

from sqlalchemy import func, select

from app.domain.entities.room import Room
from app.domain.entities.room_type import RoomType
from app.domain.ports.repositories import IRoomTypeRepository
from app.infrastructure.repositories.base import SqlAlchemyRepository


class SqlAlchemyRoomTypeRepository(SqlAlchemyRepository[RoomType], IRoomTypeRepository):
    model = RoomType

    def add(self, room_type: RoomType) -> RoomType:
        return super().add(room_type)

    def get(self, room_type_id: int) -> RoomType | None:
        return super().get(room_type_id)

    def get_by_name(self, name: str) -> RoomType | None:
        return self.session.scalar(
            select(RoomType).where(func.lower(RoomType.name) == name.strip().lower())
        )

    def list_all(self) -> list[RoomType]:
        return list(self.session.scalars(select(RoomType).order_by(RoomType.id)).all())

    def has_rooms(self, room_type_id: int) -> bool:
        return (
            self.session.scalar(select(Room.id).where(Room.room_type_id == room_type_id).limit(1))
            is not None
        )

    def delete(self, room_type: RoomType) -> None:
        self.session.delete(room_type)
