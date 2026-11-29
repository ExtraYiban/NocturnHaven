"""AUTH-01..03: registrasi, login, dan pencarian akun aktif."""

from __future__ import annotations

import re
from collections.abc import Callable

from app.core.exceptions import AuthenticationError, ConflictError, ValidationError
from app.domain.entities.user import Admin, Guest, User
from app.domain.ports.services import Clock, PasswordHasher, UnitOfWork
from app.domain.value_objects.email import Email
from app.domain.value_objects.enums import UserStatus

PASSWORD_PATTERN = re.compile(r"^(?=.*[A-Za-z])(?=.*\d).{8,}$")
PHONE_PATTERN = re.compile(r"^(?:\+62|62|0)8[1-9][0-9]{6,11}$")


class AuthService:
    def __init__(
        self,
        uow_factory: Callable[[], UnitOfWork],
        hasher: PasswordHasher,
        clock: Clock,
    ) -> None:
        self._uow_factory = uow_factory
        self._hasher = hasher
        self._clock = clock

    def register(
        self, *, name: str, email: str, phone: str, password: str
    ) -> Guest:
        normalized = Email(email)
        if not name.strip():
            raise ValidationError(
                "Nama lengkap wajib diisi",
                fields=[{"field": "name", "message": "Nama lengkap wajib diisi"}],
            )
        if not PHONE_PATTERN.fullmatch(phone.strip()):
            raise ValidationError(
                "Nomor telepon harus berformat Indonesia, misalnya 081234567890",
                fields=[{"field": "phone", "message": "Gunakan nomor Indonesia yang valid"}],
            )
        if not PASSWORD_PATTERN.fullmatch(password):
            raise ValidationError(
                "Kata sandi minimal 8 karakter dan mengandung huruf serta angka",
                fields=[
                    {
                        "field": "password",
                        "message": "Minimal 8 karakter, ada huruf dan angka",
                    }
                ],
            )
        with self._uow_factory() as uow:
            if uow.users.get_by_email(normalized.value) is not None:
                raise ConflictError(
                    "Email sudah terdaftar",
                    fields=[{"field": "email", "message": "Email ini sudah digunakan"}],
                )
            guest = Guest.register(
                name=name.strip(),
                email=normalized.value,
                phone=phone.strip(),
                password_hash=self._hasher.hash(password),
                now=self._clock.now(),
            )
            return uow.users.add(guest)

    def login(self, *, email: str, password: str) -> User:
        normalized = Email(email)
        with self._uow_factory() as uow:
            user = uow.users.get_by_email(normalized.value)
            if user is None or not self._hasher.verify(password, user.password):
                raise AuthenticationError("Email atau kata sandi tidak sesuai")
            if user.status != UserStatus.ACTIVE:
                raise AuthenticationError("Akun tidak aktif. Hubungi resepsionis.")
            return user

    def get_by_id(self, user_id: int) -> User | None:
        with self._uow_factory() as uow:
            user = uow.users.get(user_id)
            if user is not None and user.status != UserStatus.ACTIVE:
                return None
            return user

    def is_admin(self, user: User) -> bool:
        return isinstance(user, Admin)
