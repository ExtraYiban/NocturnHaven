"""Fixture parametrik untuk contract test LSP."""

from __future__ import annotations

import pytest

from app.domain.booking_states.registry import ALL_STATES
from app.domain.rules.booking_rules import (
    BookingRule,
    CheckOutAfterCheckInRule,
    GuestCapacityRule,
    NoOverlapRule,
    RoomNotInMaintenanceRule,
)


@pytest.fixture(params=ALL_STATES, ids=lambda state: state.code.value)
def lsp_state(request):
    return request.param


@pytest.fixture(
    params=[
        CheckOutAfterCheckInRule(),
        GuestCapacityRule(),
        RoomNotInMaintenanceRule(),
        NoOverlapRule(),
    ],
    ids=lambda rule: rule.code,
)
def lsp_rule(request) -> BookingRule:
    return request.param
