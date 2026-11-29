"""Money immutable berbasis Decimal (tanpa float pada uang)."""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP, InvalidOperation

from app.core.exceptions import ValidationError

CENT = Decimal("0.01")


@dataclass(frozen=True, slots=True)
class Money:
    amount: Decimal

    def __post_init__(self) -> None:
        try:
            quantized = self.amount.quantize(CENT, rounding=ROUND_HALF_UP)
        except (InvalidOperation, TypeError) as exc:
            raise ValidationError("Nominal tidak valid") from exc
        if quantized < 0:
            raise ValidationError("Nominal tidak boleh negatif")
        object.__setattr__(self, "amount", quantized)

    def times(self, multiplier: int) -> Money:
        if multiplier < 0:
            raise ValidationError("Jumlah malam tidak valid")
        return Money(self.amount * multiplier)

    def __mul__(self, multiplier: int) -> Money:
        return self.times(multiplier)

    def __rmul__(self, multiplier: int) -> Money:
        return self.times(multiplier)

    def __str__(self) -> str:
        return f"{self.amount:,.2f}"
