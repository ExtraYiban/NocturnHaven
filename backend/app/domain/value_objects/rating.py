"""Rating immutable 1–5 (FR-REVIEW-01)."""

from __future__ import annotations

from dataclasses import dataclass

from app.core.exceptions import ValidationError


@dataclass(frozen=True, slots=True)
class Rating:
    value: int

    def __post_init__(self) -> None:
        if not isinstance(self.value, int) or not 1 <= self.value <= 5:
            raise ValidationError(
                "Rating harus berupa bilangan bulat antara 1 dan 5",
                fields=[{"field": "rating", "message": "Pilih rating 1 sampai 5"}],
            )
