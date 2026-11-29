"""Room Type sesuai Lampiran A."""

from __future__ import annotations

from decimal import Decimal

from sqlalchemy import Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.exceptions import ValidationError
from app.domain.entities.base import Entity
from app.domain.value_objects.money import Money


class RoomType(Entity):
    __tablename__ = "room_types"

    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    capacity: Mapped[int] = mapped_column(nullable=False)
    price_per_night: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    @classmethod
    def create(
        cls, *, name: str, description: str | None, capacity: int, price_per_night: Money
    ) -> RoomType:
        return cls(
            name=name.strip(),
            description=description.strip() if description else None,
            capacity=capacity,
            price_per_night=price_per_night.amount,
        )

    @property
    def price(self) -> Money:
        return Money(self.price_per_night)

    def update(
        self, *, name: str, description: str | None, capacity: int, price_per_night: Money
    ) -> None:
        if capacity < 1:
            raise ValidationError("Kapasitas minimal satu tamu")
        self.name = name.strip()
        self.description = description.strip() if description else None
        self.capacity = capacity
        self.price_per_night = price_per_night.amount
