"""Hierarki error domain. Satu handler API memetakan semua turunan ke HTTP."""

from __future__ import annotations


class DomainError(Exception):
    """Akar semua error yang berasal dari aturan domain."""

    code = "DOMAIN_ERROR"
    http_status = 400

    def __init__(
        self,
        message: str,
        *,
        fields: list[dict[str, str]] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.fields = fields or []

    def payload(self) -> dict[str, object]:
        return {
            "error": {
                "code": self.code,
                "message": self.message,
                "fields": self.fields,
            }
        }


class ValidationError(DomainError):
    code = "VALIDATION_ERROR"
    http_status = 422


class NotFoundError(DomainError):
    code = "NOT_FOUND"
    http_status = 404


class ConflictError(DomainError):
    code = "CONFLICT"
    http_status = 409


class PermissionDeniedError(DomainError):
    code = "PERMISSION_DENIED"
    http_status = 403


class AuthenticationError(DomainError):
    code = "UNAUTHENTICATED"
    http_status = 401


class BusinessRuleViolation(DomainError):
    code = "BUSINESS_RULE_VIOLATION"
    http_status = 409
