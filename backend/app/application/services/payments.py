"""FR-PAY-01/02: submisi bukti, daftar antrean, verifikasi dan penolakan."""

from __future__ import annotations

from collections.abc import Callable

from app.core.exceptions import (
    BusinessRuleViolation,
    NotFoundError,
    PermissionDeniedError,
    ValidationError,
)
from app.domain.entities.payment import Payment
from app.domain.entities.user import Admin, User
from app.domain.payment_methods.base import PaymentConfig
from app.domain.payment_methods.registry import SELECTABLE_METHODS, instructions_for, method_for
from app.domain.ports.services import Clock, FileStorage, PaymentVerifier, UnitOfWork
from app.domain.value_objects.enums import (
    PaymentMethodCode,
    PaymentStatus,
    Role,
    VerificationDecision,
)

MAX_PROOF_BYTES = 2 * 1024 * 1024
ALLOWED_CONTENT_TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "application/pdf": "pdf",
}


class PaymentService(PaymentVerifier):
    def __init__(
        self,
        uow_factory: Callable[[], UnitOfWork],
        storage: FileStorage,
        clock: Clock,
        settings: PaymentConfig,
    ) -> None:
        self._uow_factory = uow_factory
        self._storage = storage
        self._clock = clock
        self._settings = settings

    def submit(
        self,
        *,
        booking_id: int,
        guest_id: int,
        method_code: PaymentMethodCode,
        content: bytes | None,
        content_type: str | None,
        filename: str | None,
    ) -> Payment:
        method = method_for(method_code)
        if method_code not in {m.code for m in SELECTABLE_METHODS}:
            raise ValidationError("Metode pembayaran tidak tersedia")
        suffix: str | None = None
        if method.requires_proof:
            suffix = ALLOWED_CONTENT_TYPES.get((content_type or "").lower())
            if suffix is None and filename:
                candidate = filename.rsplit(".", 1)[-1].lower()
                suffix = candidate if candidate in {"jpg", "jpeg", "png", "pdf"} else None
            if suffix is None:
                raise ValidationError(
                    "Bukti harus berupa file JPG, PNG, atau PDF",
                    fields=[{"field": "proof", "message": "Jenis file tidak didukung"}],
                )
            if not content:
                raise ValidationError(
                    "Bukti pembayaran wajib diunggah",
                    fields=[{"field": "proof", "message": "File belum dipilih"}],
                )
            if len(content) > MAX_PROOF_BYTES:
                raise ValidationError(
                    "Ukuran bukti maksimal 2 MB",
                    fields=[{"field": "proof", "message": "File terlalu besar"}],
                )
        with self._uow_factory() as uow:
            payment = uow.payments.get_by_booking(booking_id)
            if payment is None:
                raise NotFoundError("Pembayaran tidak ditemukan")
            if payment.booking.guest_id != guest_id:
                raise NotFoundError("Pembayaran tidak ditemukan")
            allowed, reason = payment.booking.may_receive_payment()
            if not allowed:
                raise BusinessRuleViolation(reason)
            payment.ensure_submittable(method)
            proof_name = self._storage.save(content, suffix) if suffix else None
            if proof_name:
                payment.record_proof(
                    stored_name=proof_name,
                    original_name=(filename or proof_name)[:255],
                    mime_type=(content_type or None),
                    now=self._clock.now(),
                )
            payment.submit(method, proof_name)
            return payment

    def instructions(self, method_code: PaymentMethodCode) -> str:
        return instructions_for(method_code, self._settings)

    def proof_for_guest(self, payment_id: int, guest_id: int) -> tuple[str, bytes]:
        with self._uow_factory() as uow:
            payment = uow.payments.get(payment_id)
            if payment is None or payment.booking.guest_id != guest_id:
                raise NotFoundError("Bukti pembayaran tidak ditemukan")
            if not payment.proof:
                raise NotFoundError("Bukti pembayaran tidak tersedia untuk metode ini")
            name = payment.proof
        return name, self._storage.read(name)

    def proof_for_admin(self, payment_id: int) -> tuple[str, bytes]:
        with self._uow_factory() as uow:
            payment = uow.payments.get(payment_id)
            if payment is None:
                raise NotFoundError("Bukti pembayaran tidak ditemukan")
            if not payment.proof:
                raise NotFoundError("Bukti pembayaran tidak tersedia untuk metode ini")
            name = payment.proof
        return name, self._storage.read(name)

    def get(self, payment_id: int) -> Payment:
        with self._uow_factory() as uow:
            payment = uow.payments.get(payment_id)
            if payment is None:
                raise NotFoundError("Pembayaran tidak ditemukan")
            return payment

    def list_queue(
        self, status: PaymentStatus | None, page: int, page_size: int
    ) -> tuple[list[Payment], int]:
        with self._uow_factory() as uow:
            return uow.payments.list_queue(status, page, page_size)

    def verify(
        self,
        payment_id: int,
        admin: User,
        decision: VerificationDecision,
        reason: str | None = None,
    ) -> Payment:
        if admin.role != Role.ADMIN:
            raise PermissionDeniedError("Hanya Admin yang dapat memverifikasi pembayaran")
        with self._uow_factory() as uow:
            payment = uow.payments.get(payment_id)
            if payment is None:
                raise NotFoundError("Pembayaran tidak ditemukan")
            verified_admin = uow.users.get(admin.id)
            if verified_admin is None or not isinstance(verified_admin, Admin):
                raise PermissionDeniedError("Akun Admin tidak ditemukan")
            if decision == VerificationDecision.APPROVE:
                payment.verify(verified_admin, self._clock.now())
            else:
                payment.reject(verified_admin, self._clock.now(), reason)
            return payment
