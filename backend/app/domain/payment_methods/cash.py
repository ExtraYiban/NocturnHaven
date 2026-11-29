from __future__ import annotations

from typing import ClassVar

from app.domain.payment_methods.base import PaymentMethod
from app.domain.value_objects.enums import PaymentMethodCode


class Cash(PaymentMethod):
    code: ClassVar[PaymentMethodCode] = PaymentMethodCode.CASH
    label: ClassVar[str] = "Tunai di hotel"
    requires_proof: ClassVar[bool] = False

    def instructions(
        self, *, bank_name: str, bank_account: str, ewallet_name: str, ewallet_number: str
    ) -> str:
        return "Bayar tunai di resepsionis saat check-in. Bukti pembayaran tidak diperlukan."
