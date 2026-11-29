from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.deps import AdminUser, ReportServiceDep
from app.api.v1.schemas.auth import ReportOut

router = APIRouter(prefix="/admin", tags=["Admin - Laporan"])


@router.get("/reports/summary", response_model=ReportOut)
def summary(service: ReportServiceDep, _: AdminUser) -> ReportOut:
    return ReportOut(**service.summary())
