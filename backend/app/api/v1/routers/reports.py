from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.deps import AdminUser, ReportServiceDep
from app.api.v1.schemas.auth import ReportDayOut, ReportOut, RoomTypeReportOut

router = APIRouter(prefix="/admin", tags=["Admin - Laporan"])


@router.get("/reports/summary", response_model=ReportOut)
def summary(service: ReportServiceDep, _: AdminUser) -> ReportOut:
    return ReportOut(**service.summary())


@router.get("/reports/timeseries", response_model=list[ReportDayOut])
def timeseries(
    service: ReportServiceDep,
    _: AdminUser,
    days: int = 7,
) -> list[ReportDayOut]:
    return [ReportDayOut(**row) for row in service.timeseries(days)]


@router.get("/reports/room-types", response_model=list[RoomTypeReportOut])
def room_types(service: ReportServiceDep, _: AdminUser) -> list[RoomTypeReportOut]:
    return [RoomTypeReportOut(**row) for row in service.room_types()]
