"""Riwayat bukti pembayaran dan alasan penolakan (deviasi aditif).

Revision ID: 0002_proof_history
Revises: 0001_initial
Create Date: 2026-11-29
"""

from __future__ import annotations

from alembic import op
import sqlalchemy as sa

revision = "0002_proof_history"
down_revision = "0001_initial"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("payments", sa.Column("rejection_reason", sa.String(500), nullable=True))
    op.create_table(
        "payment_proofs",
        sa.Column("id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column(
            "payment_id",
            sa.BigInteger(),
            sa.ForeignKey("payments.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("stored_name", sa.String(255), nullable=False),
        sa.Column("original_name", sa.String(255), nullable=False),
        sa.Column("mime_type", sa.String(100), nullable=True),
        sa.Column("uploaded_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_payment_proofs_payment_id", "payment_proofs", ["payment_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_payment_proofs_payment_id", table_name="payment_proofs")
    op.drop_table("payment_proofs")
    op.drop_column("payments", "rejection_reason")
