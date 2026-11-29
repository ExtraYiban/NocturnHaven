from __future__ import annotations

from typing import ClassVar

from app.domain.payment_methods.base import PaymentMethod
from app.domain.value_objects.enums import PaymentMethodCode


class BankTransfer(PaymentMethod):
    code: ClassVar[PaymentMethodCode] = PaymentMethodCode.BANK_TRANSFER
    label: ClassVar[str] = "Transfer bank"
    requires_proof: ClassVar[bool] = True

    def instructions(
        self, *, bank_name: str, bank_account: str, ewallet_name: str, ewallet_number: str
    ) -> str:
        return (
            f"Transfer ke rekening {bank_name} nomor {bank_account}. "
            "Simpan bukti transfer dan unggah pada formulir ini."
        )
