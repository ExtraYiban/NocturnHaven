"""Riwayat unggahan bukti pembayaran (deviasi aditif yang terdokumentasi).

SRS Lampiran A hanya menyimpan nama file bukti terkini di `payments.proof`.
Tabel ini melengkapi alur verifikasi dengan jejak unggahan tanpa mengubah
status Payment maupun Booking: entri terakhir adalah bukti yang sedang aktif.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.domain.entities.base import Entity


class PaymentProof(Entity):
    __tablename__ = "payment_proofs"

    payment_id: Mapped[int] = mapped_column(
        ForeignKey("payments.id", ondelete="CASCADE"), nullable=False, index=True
    )
    stored_name: Mapped[str] = mapped_column(String(255), nullable=False)
    original_name: Mapped[str] = mapped_column(String(255), nullable=False)
    mime_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    payment: Mapped["Payment"] = relationship(back_populates="proofs")  # noqa: F821

    @classmethod
    def create(
        cls,
        *,
        stored_name: str,
        original_name: str,
        mime_type: str | None,
        uploaded_at: datetime,
    ) -> PaymentProof:
        return cls(
            stored_name=stored_name,
            original_name=original_name,
            mime_type=mime_type,
            uploaded_at=uploaded_at,
        )
