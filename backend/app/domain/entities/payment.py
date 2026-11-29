"""Payment: submisi bukti, verifikasi, dan penolakan."""

from __future__ import annotations

from datetime import datetime
from decimal import Decimal

from sqlalchemy import BigInteger, DateTime, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.exceptions import BusinessRuleViolation
from app.domain.entities.base import Entity
from app.domain.entities.payment_proof import PaymentProof
from app.domain.entities.user import Admin
from app.domain.payment_methods.base import PaymentMethod
from app.domain.value_objects.enums import BookingStatus, PaymentMethodCode, PaymentStatus


class Payment(Entity):
    __tablename__ = "payments"

    booking_id: Mapped[int] = mapped_column(
        ForeignKey("bookings.id"), nullable=False, unique=True, index=True
    )
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    _method: Mapped[str] = mapped_column("method", String(30), nullable=False)
    proof: Mapped[str | None] = mapped_column(String(255), nullable=True)
    _status: Mapped[str] = mapped_column("status", String(30), nullable=False, index=True)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    verified_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    rejection_reason: Mapped[str | None] = mapped_column(String(500), nullable=True)

    booking: Mapped[Booking] = relationship(back_populates="payment", lazy="joined")
    verifier: Mapped[Admin | None] = relationship(lazy="joined")
    proofs: Mapped[list[PaymentProof]] = relationship(
        back_populates="payment",
        cascade="all, delete-orphan",
        lazy="selectin",
        order_by="PaymentProof.uploaded_at",
    )

    @classmethod
    def create(cls, *, booking: Booking, amount: Decimal) -> Payment:
        return cls(
            booking=booking,
            booking_id=booking.id,
            amount=amount,
            _method=PaymentMethodCode.UNSET.value,
            proof=None,
            _status=PaymentStatus.UNPAID.value,
            verified_at=None,
            verified_by=None,
            rejection_reason=None,
            proofs=[],
        )

    @property
    def status(self) -> PaymentStatus:
        return PaymentStatus(self._status)

    @property
    def method_code(self) -> PaymentMethodCode:
        return PaymentMethodCode(self._method)

    @property
    def method_label(self) -> str:
        if self.method_code == PaymentMethodCode.UNSET:
            return "Belum dipilih"
        from app.domain.payment_methods.registry import method_for

        return method_for(self.method_code).label

    def ensure_submittable(self, method: PaymentMethod) -> None:
        if self.status not in (PaymentStatus.UNPAID, PaymentStatus.REJECTED):
            raise BusinessRuleViolation("Pembayaran ini tidak dapat dikirim ulang")
        if method.code == PaymentMethodCode.UNSET:
            raise BusinessRuleViolation("Metode pembayaran belum dipilih")

    def record_proof(
        self, *, stored_name: str, original_name: str, mime_type: str | None, now: datetime
    ) -> None:
        """Simpan jejak unggahan; entri terakhir adalah bukti aktif."""
        self.proofs.append(
            PaymentProof.create(
                stored_name=stored_name,
                original_name=original_name,
                mime_type=mime_type,
                uploaded_at=now,
            )
        )

    def submit(self, method: PaymentMethod, proof: str | None) -> None:
        self.ensure_submittable(method)
        if method.requires_proof and not proof:
            raise BusinessRuleViolation("Bukti pembayaran wajib diunggah untuk metode ini")
        if not method.requires_proof:
            proof = None
        self._method = method.code.value
        self.proof = proof
        self._status = PaymentStatus.PENDING_VERIFICATION.value
        self.verified_at = None
        self.verified_by = None
        self.rejection_reason = None

    def verify(self, admin: Admin, now: datetime) -> None:
        if self.status != PaymentStatus.PENDING_VERIFICATION:
            raise BusinessRuleViolation("Pembayaran tidak menunggu verifikasi")
        if self.booking.status != BookingStatus.PENDING_PAYMENT:
            raise BusinessRuleViolation("Booking tidak lagi menunggu pembayaran")
        self._status = PaymentStatus.VERIFIED.value
        self.verified_at = now
        self.verified_by = admin.id
        self.verifier = admin
        self.booking.confirm(self.status.value)

    def reject(self, admin: Admin, now: datetime, reason: str | None = None) -> None:
        if self.status != PaymentStatus.PENDING_VERIFICATION:
            raise BusinessRuleViolation("Pembayaran tidak menunggu verifikasi")
        if self.booking.status != BookingStatus.PENDING_PAYMENT:
            raise BusinessRuleViolation("Booking tidak lagi menunggu pembayaran")
        self._status = PaymentStatus.REJECTED.value
        self.verified_at = now
        self.verified_by = admin.id
        self.verifier = admin
        self.rejection_reason = reason.strip()[:500] if reason else None


from app.domain.entities.booking import Booking  # noqa: E402
