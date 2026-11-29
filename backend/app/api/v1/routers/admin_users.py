from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.deps import AdminUser, Pagination, UserServiceDep
from app.api.v1.schemas.auth import StatusUpdateRequest, UserOut
from app.api.v1.schemas.common import Page, page_of
from app.api.v1.schemas.serializers import user_out

router = APIRouter(prefix="/admin", tags=["Admin - Pengguna"])


@router.get("/users", response_model=Page[UserOut])
def list_users(pagination: Pagination, service: UserServiceDep, _: AdminUser):
    page, page_size = pagination
    users, total = service.list_guests(page, page_size)
    return page_of([user_out(user) for user in users], page, page_size, total)


@router.patch("/users/{user_id}/status", response_model=UserOut)
def set_status(
    user_id: int, request: StatusUpdateRequest, service: UserServiceDep, _: AdminUser
) -> UserOut:
    return user_out(service.set_status(user_id, request.status))
