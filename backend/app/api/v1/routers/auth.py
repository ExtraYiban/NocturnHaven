from __future__ import annotations

from fastapi import APIRouter, Response, status

from app.api.v1.deps import (
    AuthServiceDep,
    ContainerDep,
    CurrentUser,
)
from app.api.v1.schemas.auth import LoginRequest, MessageOut, RegisterRequest
from app.api.v1.schemas.serializers import user_out
from app.api.v1.schemas.auth import UserOut

router = APIRouter(prefix="/auth", tags=["Autentikasi"])


@router.post("/register", response_model=MessageOut, status_code=status.HTTP_201_CREATED)
def register(request: RegisterRequest, service: AuthServiceDep) -> MessageOut:
    service.register(
        name=request.name, email=request.email, phone=request.phone, password=request.password
    )
    return MessageOut(message="Akun berhasil dibuat. Silakan masuk dengan email tersebut.")


@router.post("/login", response_model=UserOut)
def login(
    request: LoginRequest,
    response: Response,
    service: AuthServiceDep,
    container: ContainerDep,
) -> UserOut:
    user = service.login(email=request.email, password=request.password)
    token = container.tokens.encode(user)
    response.set_cookie(
        key="hotel_session",
        value=token,
        httponly=True,
        samesite="lax",
        secure=container.settings.effective_cookie_secure,
        max_age=container.settings.jwt_expire_seconds,
        path="/",
    )
    return user_out(user)


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser) -> UserOut:
    return user_out(user)


@router.post("/logout", response_model=MessageOut)
def logout(response: Response, container: ContainerDep) -> MessageOut:
    response.delete_cookie(
        "hotel_session",
        path="/",
        httponly=True,
        samesite="lax",
        secure=container.settings.effective_cookie_secure,
    )
    return MessageOut(message="Anda telah keluar dari sesi.")
