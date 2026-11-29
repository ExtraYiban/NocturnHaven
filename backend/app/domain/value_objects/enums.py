"""Status/status utama SRS Bagian 9 (StrEnum, aman untuk disimpan sebagai VARCHAR)."""

from __future__ import annotations

from enum import StrEnum


class Role(StrEnum):
    USER = "USER"
    GUEST = "GUEST"
    ADMIN = "ADMIN"


class UserStatus(StrEnum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"


class BookingStatus(StrEnum):
    PENDING_PAYMENT = "PENDING_PAYMENT"
    CONFIRMED = "CONFIRMED"
    CHECKED_IN = "CHECKED_IN"
    CHECKED_OUT = "CHECKED_OUT"
    CANCELLED = "CANCELLED"


BLOCKING_BOOKING_STATUSES: tuple[str, ...] = (
    BookingStatus.PENDING_PAYMENT.value,
    BookingStatus.CONFIRMED.value,
    BookingStatus.CHECKED_IN.value,
)


class PaymentStatus(StrEnum):
    UNPAID = "UNPAID"
    PENDING_VERIFICATION = "PENDING_VERIFICATION"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"


class PaymentMethodCode(StrEnum):
    UNSET = "UNSET"
    BANK_TRANSFER = "BANK_TRANSFER"
    EWALLET = "EWALLET"
    CASH = "CASH"


class RoomStatus(StrEnum):
    CLEAN = "CLEAN"
    DIRTY = "DIRTY"
    MAINTENANCE = "MAINTENANCE"


class VerificationDecision(StrEnum):
    APPROVE = "APPROVE"
    REJECT = "REJECT"
