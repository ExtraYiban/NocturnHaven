"""Pemetaan status -> objek state (polimorfisme, substitusi LSP)."""

from __future__ import annotations

from app.domain.booking_states.base import BookingState
from app.domain.booking_states.cancelled import CancelledState
from app.domain.booking_states.checked_in import CheckedInState
from app.domain.booking_states.checked_out import CheckedOutState
from app.domain.booking_states.confirmed import ConfirmedState
from app.domain.booking_states.pending_payment import PendingPaymentState
from app.domain.value_objects.enums import BookingStatus

STATE_REGISTRY: dict[BookingStatus, BookingState] = {
    BookingStatus.PENDING_PAYMENT: PendingPaymentState(),
    BookingStatus.CONFIRMED: ConfirmedState(),
    BookingStatus.CHECKED_IN: CheckedInState(),
    BookingStatus.CHECKED_OUT: CheckedOutState(),
    BookingStatus.CANCELLED: CancelledState(),
}

ALL_STATES: tuple[BookingState, ...] = tuple(STATE_REGISTRY.values())


def state_for(status: BookingStatus) -> BookingState:
    return STATE_REGISTRY[status]
