from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.api.v1.deps import get_session_factory
from app.core.config import DEFAULT_JWT_SECRET, Settings, normalize_database_url
from app.main import app


def test_normalize_database_url_converts_postgres_schemes() -> None:
    assert (
        normalize_database_url("postgres://u:p@db:5432/app")
        == "postgresql+psycopg://u:p@db:5432/app"
    )
    assert (
        normalize_database_url("postgresql://u:p@db:5432/app")
        == "postgresql+psycopg://u:p@db:5432/app"
    )
    assert (
        normalize_database_url("postgresql+psycopg://u:p@db:5432/app")
        == "postgresql+psycopg://u:p@db:5432/app"
    )


def test_production_validation_rejects_default_or_short_jwt_secret() -> None:
    Settings(environment="development", jwt_secret=DEFAULT_JWT_SECRET).validate_production_config()

    with pytest.raises(RuntimeError):
        Settings(environment="production", jwt_secret=DEFAULT_JWT_SECRET).validate_production_config()

    with pytest.raises(RuntimeError):
        Settings(environment="production", jwt_secret="terlalu-pendek").validate_production_config()

    with pytest.raises(RuntimeError):
        Settings(
            environment="production",
            jwt_secret="GANTI_DENGAN_HASIL_OPENSSL_RAND_HEX_32",
        ).validate_production_config()

    with pytest.raises(RuntimeError):
        Settings(
            environment="production",
            jwt_secret="0123456789abcdef0123456789abcdef",
            admin_password="GANTI_PASSWORD_ADMIN_YANG_KUAT",
        ).validate_production_config()

    with pytest.raises(RuntimeError):
        Settings(
            environment="production",
            jwt_secret="0123456789abcdef0123456789abcdef",
            database_url="postgresql+psycopg://nocturnhaven:GANTI_PASSWORD_DB_YANG_KUAT@db:5432/nocturnhaven",
        ).validate_production_config()

    Settings(
        environment="production",
        jwt_secret="0123456789abcdef0123456789abcdef",
    ).validate_production_config()


def test_effective_trusted_hosts_includes_internal_hosts_when_restricted() -> None:
    wildcard = Settings(trusted_hosts="*")
    assert wildcard.effective_trusted_hosts == ["*"]

    restricted = Settings(trusted_hosts="hotel.example.com, www.hotel.example.com")
    assert restricted.effective_trusted_hosts == [
        "hotel.example.com",
        "www.hotel.example.com",
        "127.0.0.1",
        "localhost",
        "backend",
    ]


def test_production_defaults_and_overrides() -> None:
    prod = Settings(environment="production", jwt_secret="x" * 32)
    assert prod.is_production is True
    assert prod.effective_cookie_secure is True
    assert prod.docs_enabled is False
    assert prod.should_seed_demo is False

    prod_override = Settings(
        environment="production",
        jwt_secret="x" * 32,
        cookie_secure=False,
        enable_api_docs=True,
        seed_demo_data=True,
    )
    assert prod_override.effective_cookie_secure is False
    assert prod_override.docs_enabled is True
    assert prod_override.should_seed_demo is True


def test_health_endpoints_report_status() -> None:
    class HealthySession:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return None

        def execute(self, _stmt):
            return 1

    class BrokenSession:
        def __enter__(self):
            raise RuntimeError("db down")

        def __exit__(self, *args):
            return None

    with TestClient(app) as client:
        assert client.get("/health").status_code == 200

        app.dependency_overrides[get_session_factory] = lambda: HealthySession
        res_ok = client.get("/api/v1/health")
        assert res_ok.status_code == 200
        assert res_ok.json()["status"] == "ok"
        assert res_ok.json()["storage"] == "ok"
        assert res_ok.headers.get("X-Request-ID")

        app.dependency_overrides[get_session_factory] = lambda: BrokenSession
        res_down = client.get("/api/v1/health")
        assert res_down.status_code == 503
        assert res_down.json()["status"] == "degraded"

    app.dependency_overrides.clear()
