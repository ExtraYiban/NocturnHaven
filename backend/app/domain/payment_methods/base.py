"""Polimorfisme metode pembayaran:ubah kelas, bukan service."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import ClassVar, Protocol

from app.domain.value_objects.enums import PaymentMethodCode


class PaymentConfig(Protocol):
    bank_name: str
    bank_account_number: str
    ewallet_name: str
    ewallet_number: str


class PaymentMethod(ABC):
    code: ClassVar[PaymentMethodCode]
    label: ClassVar[str]
    requires_proof: ClassVar[bool]

    @abstractmethod
    def instructions(
        self, *, bank_name: str, bank_account: str, ewallet_name: str, ewallet_number: str
    ) -> str:
        """Instruksi pembayaran yang ditampilkan Guest (dari konfigurasi)."""
