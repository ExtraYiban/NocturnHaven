"""User -> Guest / Admin, single-table inheritance dengan discriminator `role`."""

from __future__ import annotations

from datetime import datetime
from typing import Any, ClassVar

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.exceptions import BusinessRuleViolation
from app.domain.entities.base import Entity
from app.domain.value_objects.enums import Role, UserStatus

PERMISSIONS_GUEST: frozenset[str] = frozenset(
    {
        "booking:create",
        "booking:read:own",
        "booking:cancel:own",
        "payment:submit:own",
        "review:create:own",
    }
)
PERMISSIONS_ADMIN: frozenset[str] = frozenset(
    {
        "user:read",
        "user:manage",
        "room_type:manage",
        "room:manage",
        "booking:read:all",
        "booking:operate",
        "payment:verify",
        "report:read",
    }
)


class User(Entity):
    __tablename__ = "users"

    name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(150), nullable=False, unique=True, index=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    # Hash argon2; tidak pernah diekspos oleh skema respons.
    password: Mapped[str] = mapped_column(String(255), nullable=False)
    _role: Mapped[str] = mapped_column("role", String(20), nullable=False)
    _status: Mapped[str] = mapped_column("status", String(20), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    __mapper_args__ = {
        "polymorphic_on": "_role",
        "polymorphic_identity": Role.USER.value,
    }

    permissions: ClassVar[frozenset[str]] = frozenset()
    home_path: ClassVar[str] = "/"

    @property
    def role(self) -> Role:
        return Role(self._role)

    @property
    def status(self) -> UserStatus:
        return UserStatus(self._status)

    @property
    def public_id(self) -> int:
        return self.id

    def activate(self) -> None:
        self._status = UserStatus.ACTIVE.value

    def deactivate(self) -> None:
        self._status = UserStatus.INACTIVE.value

    def has_permission(self, permission: str) -> bool:
        return permission in self.permissions

    def __repr__(self) -> str:  # pragma: no cover - debugging
        return f"<User {self.email} {self._role}>"


class Guest(User):
    permissions: ClassVar[frozenset[str]] = PERMISSIONS_GUEST
    home_path: ClassVar[str] = "/rooms"

    __mapper_args__ = {"polymorphic_identity": Role.GUEST.value}

    bookings: Mapped[list["Booking"]] = relationship(back_populates="guest", lazy="raise")

    @classmethod
    def register(
        cls,
        *,
        name: str,
        email: str,
        phone: str | None,
        password_hash: str,
        now: datetime,
    ) -> Guest:
        return cls(
            name=name,
            email=email,
            phone=phone,
            password=password_hash,
            _role=Role.GUEST.value,
            _status=UserStatus.ACTIVE.value,
            created_at=now,
        )


class Admin(User):
    permissions: ClassVar[frozenset[str]] = PERMISSIONS_ADMIN
    home_path: ClassVar[str] = "/admin"

    __mapper_args__ = {"polymorphic_identity": Role.ADMIN.value}

    @classmethod
    def create(
        cls,
        *,
        name: str,
        email: str,
        password_hash: str,
        now: datetime,
    ) -> Admin:
        return cls(
            name=name,
            email=email,
            phone=None,
            password=password_hash,
            _role=Role.ADMIN.value,
            _status=UserStatus.ACTIVE.value,
            created_at=now,
        )

    def deactivate(self) -> None:
        raise BusinessRuleViolation("Akun Admin tidak dapat dinonaktifkan")

    def activate(self) -> None:
        raise BusinessRuleViolation("Status akun Admin tidak dapat diubah")


def is_admin(user: Any) -> bool:
    return isinstance(user, Admin)
