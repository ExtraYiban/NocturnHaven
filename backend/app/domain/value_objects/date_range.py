"""DateRange immutable: validasi BR-01 dan interval setengah-terbuka [in, out)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from app.core.exceptions import ValidationError


@dataclass(frozen=True, slots=True)
class DateRange:
    check_in: date
    check_out: date

    def __post_init__(self) -> None:
        if self.check_out <= self.check_in:
            raise ValidationError(
                "Tanggal check-out harus lebih besar daripada tanggal check-in",
                fields=[
                    {
                        "field": "check_out_date",
                        "message": "Tanggal check-out harus setelah tanggal check-in",
                    }
                ],
            )

    @property
    def nights(self) -> int:
        return (self.check_out - self.check_in).days

    def overlaps(self, other: DateRange) -> bool:
        return self.check_in < other.check_out and other.check_in < self.check_out

    def contains(self, day: date) -> bool:
        return self.check_in <= day < self.check_out
