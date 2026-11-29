from __future__ import annotations

from app.core.exceptions import ValidationError
from app.domain.payment_methods.base import PaymentMethod
from app.domain.payment_methods.bank_transfer import BankTransfer
from app.domain.payment_methods.cash import Cash
from app.domain.payment_methods.ewallet import EWallet
from app.domain.value_objects.enums import PaymentMethodCode

METHODS: dict[PaymentMethodCode, PaymentMethod] = {
    PaymentMethodCode.BANK_TRANSFER: BankTransfer(),
    PaymentMethodCode.EWALLET: EWallet(),
    PaymentMethodCode.CASH: Cash(),
}

SELECTABLE_METHODS: tuple[PaymentMethod, ...] = tuple(METHODS.values())


def method_for(code: PaymentMethodCode) -> PaymentMethod:
    try:
        return METHODS[code]
    except KeyError as exc:
        raise ValidationError("Metode pembayaran tidak dikenal") from exc
