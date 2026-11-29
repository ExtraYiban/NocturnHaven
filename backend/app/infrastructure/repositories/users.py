from __future__ import annotations

from sqlalchemy import func, select

from app.domain.entities.user import Guest, User
from app.domain.ports.repositories import IUserRepository
from app.infrastructure.repositories.base import SqlAlchemyRepository


class SqlAlchemyUserRepository(SqlAlchemyRepository[User], IUserRepository):
    model = User

    def add(self, user: User) -> User:
        return super().add(user)

    def get(self, user_id: int) -> User | None:
        return super().get(user_id)

    def get_by_email(self, email: str) -> User | None:
        return self.session.scalar(select(User).where(func.lower(User.email) == email.lower()))

    def list_guests(self, page: int, page_size: int) -> tuple[list[Guest], int]:
        total = self.session.scalar(select(func.count()).select_from(Guest)) or 0
        rows = self.session.scalars(
            select(Guest).order_by(Guest.id.desc()).limit(page_size).offset((page - 1) * page_size)
        ).all()
        return list(rows), total
