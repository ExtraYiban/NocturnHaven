"""Konfigurasi aplikasi dari environment (pydantic-settings)."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url

DEFAULT_JWT_SECRET = "ganti-dengan-rahasia-panjang-yang-unik-dan-aman"
DEFAULT_ADMIN_PASSWORD = "Admin1234"
_PLACEHOLDER_PREFIXES = ("GANTI_", "CHANGE_ME", "CHANGEME", "REPLACE_ME")


def is_placeholder_secret(value: str) -> bool:
    """Deteksi nilai placeholder dari template `.env` agar tidak lolos di produksi."""
    trimmed = value.strip()
    if not trimmed:
        return True
    upper = trimmed.upper()
    return (
        trimmed == DEFAULT_JWT_SECRET
        or "ganti-dengan" in trimmed.lower()
        or upper.startswith(_PLACEHOLDER_PREFIXES)
    )


def normalize_database_url(url: str) -> str:
    """Pastikan URL PostgreSQL dari PaaS/DevOps memakai driver psycopg v3."""
    trimmed = url.strip()
    if trimmed.startswith("postgres://"):
        return "postgresql+psycopg://" + trimmed.removeprefix("postgres://")
    if trimmed.startswith("postgresql://"):
        return "postgresql+psycopg://" + trimmed.removeprefix("postgresql://")
    return trimmed


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    database_url: str = "postgresql+psycopg://nocturnhaven:nocturnhaven@localhost:5432/nocturnhaven"
    test_database_url: str = ""
    jwt_secret: str = DEFAULT_JWT_SECRET
    jwt_expire_seconds: int = 28_800
    admin_email: str = "admin@nocturnhaven.com"
    admin_password: str = DEFAULT_ADMIN_PASSWORD
    hotel_name: str = "Nocturn Haven"
    hotel_timezone: str = "Asia/Jakarta"
    bank_name: str = "Bank Mandiri"
    bank_account_number: str = "1234567890123"
    ewallet_name: str = "GoPay"
    ewallet_number: str = "081234567890"
    proof_storage_dir: str = "./proofs"
    environment: str = "development"
    backend_origin: str = "http://localhost:8000"

    # Pengaturan operasional & produksi untuk DevOps
    cookie_secure: bool | None = None
    enable_api_docs: bool | None = None
    cors_origins: str = ""
    trusted_hosts: str = "*"
    internal_trusted_hosts: str = "127.0.0.1,localhost,backend"
    db_pool_size: int = 10
    db_max_overflow: int = 20
    db_pool_recycle: int = 1800
    db_pool_timeout: int = 30
    log_level: str = "INFO"
    seed_demo_data: bool | None = None

    @field_validator("database_url", "test_database_url", mode="before")
    @classmethod
    def _normalize_db_urls(cls, value: object) -> object:
        if isinstance(value, str) and value:
            return normalize_database_url(value)
        return value

    @property
    def proof_dir(self) -> Path:
        return Path(self.proof_storage_dir)

    @property
    def is_production(self) -> bool:
        return self.environment.lower() == "production"

    @property
    def effective_cookie_secure(self) -> bool:
        if self.cookie_secure is not None:
            return self.cookie_secure
        return self.is_production

    @property
    def docs_enabled(self) -> bool:
        if self.enable_api_docs is not None:
            return self.enable_api_docs
        return not self.is_production

    @property
    def should_seed_demo(self) -> bool:
        if self.seed_demo_data is not None:
            return self.seed_demo_data
        return not self.is_production

    @property
    def cors_origin_list(self) -> list[str]:
        return [item.strip() for item in self.cors_origins.split(",") if item.strip()]

    @property
    def trusted_host_list(self) -> list[str]:
        return [item.strip() for item in self.trusted_hosts.split(",") if item.strip()]

    @property
    def effective_trusted_hosts(self) -> list[str]:
        hosts = self.trusted_host_list
        if not hosts or "*" in hosts:
            return hosts
        merged = list(hosts)
        for internal in self.internal_trusted_hosts.split(","):
            candidate = internal.strip()
            if candidate and candidate not in merged:
                merged.append(candidate)
        return merged

    def validate_production_config(self) -> None:
        if not self.is_production:
            return
        secret = self.jwt_secret.strip()
        if is_placeholder_secret(secret) or len(secret) < 32:
            raise RuntimeError(
                "Konfigurasi produksi tidak aman: JWT_SECRET wajib diubah dan minimal 32 karakter."
            )
        if is_placeholder_secret(self.admin_password):
            raise RuntimeError(
                "Konfigurasi produksi tidak aman: ADMIN_PASSWORD masih memakai placeholder."
            )
        try:
            db_password = make_url(self.database_url).password or ""
        except Exception:
            db_password = ""
        if db_password and is_placeholder_secret(db_password):
            raise RuntimeError(
                "Konfigurasi produksi tidak aman: password DATABASE_URL masih memakai placeholder."
            )


@lru_cache
def get_settings() -> Settings:
    return Settings()
