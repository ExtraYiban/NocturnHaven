from __future__ import annotations

from app.core.config import Settings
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


def instructions_for(code: PaymentMethodCode, settings: Settings) -> str:
    """Teks yang ditampilkan Guest, sumbernya konfigurasi hotel."""
    return method_for(code).instructions(
        bank_name=settings.bank_name,
        bank_account=settings.bank_account_number,
        ewallet_name=settings.ewallet_name,
        ewallet_number=settings.ewallet_number,
    )


def all_instructions(settings: Settings) -> dict[str, str]:
    return {method.code.value: instructions_for(method.code, settings) for method in SELECTABLE_METHODS}
