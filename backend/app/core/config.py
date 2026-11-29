"""Konfigurasi aplikasi dari environment (pydantic-settings)."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    database_url: str = "postgresql+psycopg://nocturnhaven:nocturnhaven@localhost:5432/nocturnhaven"
    test_database_url: str = ""
    jwt_secret: str = "ganti-dengan-rahasia-panjang-yang-unik-dan-aman"
    jwt_expire_seconds: int = 28_800
    admin_email: str = "admin@nocturnhaven.com"
    admin_password: str = "Admin1234"
    hotel_name: str = "Nocturn Haven"
    hotel_timezone: str = "Asia/Jakarta"
    bank_name: str = "Bank Mandiri"
    bank_account_number: str = "1234567890123"
    ewallet_name: str = "GoPay"
    ewallet_number: str = "081234567890"
    proof_storage_dir: str = "./proofs"
    environment: str = "development"
    backend_origin: str = "http://localhost:8000"

    @property
    def proof_dir(self) -> Path:
        return Path(self.proof_storage_dir)

    @property
    def is_production(self) -> bool:
        return self.environment.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
