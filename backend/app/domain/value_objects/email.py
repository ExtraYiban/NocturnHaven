"""Email immutable dinormalisasi lowercase (keputusan D-15)."""

from __future__ import annotations

import re
from dataclasses import dataclass

from app.core.exceptions import ValidationError

EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


@dataclass(frozen=True, slots=True)
class Email:
    value: str

    def __post_init__(self) -> None:
        normalized = self.value.strip().lower()
        if len(normalized) > 150 or not EMAIL_PATTERN.fullmatch(normalized):
            raise ValidationError(
                "Format email tidak valid",
                fields=[{"field": "email", "message": "Masukkan alamat email yang valid"}],
            )
        object.__setattr__(self, "value", normalized)

    def __str__(self) -> str:
        return self.value
