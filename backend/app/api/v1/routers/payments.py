from __future__ import annotations

from typing import Literal

from fastapi import APIRouter
from fastapi.responses import Response

from app.api.v1.deps import (
    AdminUser,
    ContainerDep,
    CurrentUser,
    Pagination,
    PaymentServiceDep,
    PaymentVerifierDep,
)
from app.api.v1.schemas.auth import PaymentOut, PaymentVerificationRequest
from app.api.v1.schemas.common import Page, page_of
from app.api.v1.schemas.serializers import payment_out
from app.domain.value_objects.enums import PaymentStatus, Role

router = APIRouter(prefix="", tags=["Pembayaran"])

MEDIA_TYPES = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".pdf": "application/pdf"}


@router.get("/payments/{payment_id}/proof")
def get_proof(
    payment_id: int, service: PaymentServiceDep, user: CurrentUser
) -> Response:
    if user.role == Role.ADMIN:
        name, content = service.proof_for_admin(payment_id)
    else:
        name, content = service.proof_for_guest(payment_id, user.id)
    suffix = "." + name.rsplit(".", 1)[-1].lower()
    return Response(
        content=content,
        media_type=MEDIA_TYPES.get(suffix, "application/octet-stream"),
        headers={"Content-Disposition": f'inline; filename="{name}"'},
    )


@router.get("/admin/payments", response_model=Page[PaymentOut])
def list_payments(
    pagination: Pagination,
    service: PaymentServiceDep,
    container: ContainerDep,
    _: AdminUser,
    status: PaymentStatus | Literal["ALL"] | None = PaymentStatus.PENDING_VERIFICATION,
) -> Page[PaymentOut]:
    page, page_size = pagination
    status_filter = None if status in (None, "ALL") else status
    payments, total = service.list_queue(status_filter, page, page_size)
    return page_of([payment_out(p, container.settings) for p in payments], page, page_size, total)


@router.get("/admin/payments/{payment_id}", response_model=PaymentOut)
def get_payment(
    payment_id: int,
    service: PaymentServiceDep,
    container: ContainerDep,
    _: AdminUser,
) -> PaymentOut:
    payment = service.get(payment_id)
    return payment_out(payment, container.settings)


@router.post("/admin/payments/{payment_id}/verify", response_model=PaymentOut)
def verify_payment(
    payment_id: int,
    request: PaymentVerificationRequest,
    verifier: PaymentVerifierDep,
    container: ContainerDep,
    admin: AdminUser,
) -> PaymentOut:
    payment = verifier.verify(payment_id, admin, request.decision, request.reason)
    return payment_out(payment, container.settings)
