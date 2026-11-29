from __future__ import annotations

from typing import ClassVar

from app.domain.payment_methods.base import PaymentMethod
from app.domain.value_objects.enums import PaymentMethodCode


class EWallet(PaymentMethod):
    code: ClassVar[PaymentMethodCode] = PaymentMethodCode.EWALLET
    label: ClassVar[str] = "Dompet digital"
    requires_proof: ClassVar[bool] = True

    def instructions(
        self, *, bank_name: str, bank_account: str, ewallet_name: str, ewallet_number: str
    ) -> str:
        return (
            f"Kirim pembayaran melalui {ewallet_name} ke nomor {ewallet_number}. "
            "Simpan bukti transaksi dan unggah pada formulir ini."
        )
