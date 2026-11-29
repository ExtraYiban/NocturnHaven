"""Skema request/respons untuk seluruh endpoint v1."""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, EmailStr, Field

from app.api.v1.schemas.common import ORMModel


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    phone: str = Field(min_length=8, max_length=20)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class UserOut(ORMModel):
    id: int
    name: str
    email: str
    phone: str | None
    role: str
    status: str
    created_at: datetime


class RoomTypeOut(ORMModel):
    id: int
    name: str
    description: str | None
    capacity: int
    price_per_night: Decimal
    currency: str = "IDR"


class RoomSummaryOut(ORMModel):
    id: int
    room_number: str
    room_type_id: int
    room_type_name: str
    capacity: int
    price_per_night: Decimal
    status: str


class RoomOut(RoomSummaryOut):
    room_type: RoomTypeOut


class RoomTypeCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str | None = None
    capacity: int = Field(ge=1, le=20)
    price_per_night: Decimal = Field(gt=0)


class RoomTypeUpdateRequest(RoomTypeCreateRequest):
    pass


class RoomCreateRequest(BaseModel):
    room_number: str = Field(min_length=1, max_length=20)
    room_type_id: int = Field(gt=0)
    status: Literal["CLEAN", "DIRTY", "MAINTENANCE"] = "CLEAN"


class RoomUpdateRequest(RoomCreateRequest):
    pass


class AvailabilityRequest(BaseModel):
    check_in: date
    check_out: date
    guests: int = Field(ge=1)


class BookingCreateRequest(BaseModel):
    room_id: int = Field(gt=0)
    check_in_date: date
    check_out_date: date
    guest_count: int = Field(ge=1, le=20)


class PaymentBookingOut(BaseModel):
    id: int
    guest_name: str
    room_number: str
    check_in_date: date
    check_out_date: date
    status: str
    total_amount: Decimal


class PaymentProofOut(ORMModel):
    id: int
    original_name: str
    mime_type: str | None
    uploaded_at: datetime


class PaymentOut(ORMModel):
    id: int
    booking_id: int
    amount: Decimal
    method: str
    method_label: str
    status: str
    proof_available: bool
    proof_mime: str | None = None
    verified_at: datetime | None
    instructions: str = ""
    booking_summary: PaymentBookingOut | None = None
    rejection_reason: str | None = None
    proofs: list[PaymentProofOut] = Field(default_factory=list)


class ReviewOut(ORMModel):
    id: int
    booking_id: int
    rating: int
    comment: str | None
    created_at: datetime


class BookingActionOut(BaseModel):
    allowed: bool
    reason: str


class BookingOut(ORMModel):
    id: int
    guest_id: int
    guest_name: str = ""
    guest_email: str = ""
    room: RoomSummaryOut
    check_in_date: date
    check_out_date: date
    guest_count: int
    nights: int
    status: str
    status_label: str
    total_amount: Decimal
    currency: str = "IDR"
    created_at: datetime
    checked_in_at: datetime | None = None
    checked_out_at: datetime | None = None
    actions: dict[str, BookingActionOut] = Field(default_factory=dict)
    payment_instructions: dict[str, str] = Field(default_factory=dict)
    payment: PaymentOut | None = None
    review: ReviewOut | None = None


class PaymentSubmitRequest(BaseModel):
    method: Literal["BANK_TRANSFER", "EWALLET", "CASH"]


class PaymentVerificationRequest(BaseModel):
    decision: Literal["APPROVE", "REJECT"]
    reason: str | None = Field(default=None, max_length=500)


class ReviewCreateRequest(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str | None = Field(default=None, max_length=1000)


class StatusUpdateRequest(BaseModel):
    status: Literal["ACTIVE", "INACTIVE"]


class ReportOut(BaseModel):
    bookings: dict[str, int]
    payments: dict[str, object]
    rooms: dict[str, int]


class ReportDayOut(BaseModel):
    date: date
    bookings: int
    revenue: Decimal


class RoomTypeReportOut(BaseModel):
    room_type: str
    bookings: int
    value: Decimal


class MessageOut(BaseModel):
    message: str
