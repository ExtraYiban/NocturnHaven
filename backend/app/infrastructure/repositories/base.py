"""Repository generik: hanya persistensi, tidak ada aturan bisnis."""

from __future__ import annotations

from typing import Generic, TypeVar

from sqlalchemy.orm import Session

from app.domain.entities.base import Entity

T = TypeVar("T", bound=Entity)


class SqlAlchemyRepository(Generic[T]):
    model: type[T]

    def __init__(self, session: Session) -> None:
        self.session = session

    def add(self, entity: T) -> T:
        self.session.add(entity)
        self.session.flush()
        return entity

    def get(self, entity_id: int) -> T | None:
        return self.session.get(self.model, entity_id)

    def save(self, entity: T) -> T:
        self.session.flush()
        return entity
