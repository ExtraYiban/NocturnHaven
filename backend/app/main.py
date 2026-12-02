"""Aplikasi FastAPI: satu origin dengan Next.js, format error seragam."""

from __future__ import annotations

import logging
import os
import re
from contextlib import asynccontextmanager
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.v1.deps import ContainerDep, SessionFactory, get_container, get_session_factory
from app.api.v1.routers import (
    admin_operations,
    admin_users,
    auth,
    bookings,
    catalog,
    payments,
    reports,
)
from app.core.config import DEFAULT_ADMIN_PASSWORD, get_settings
from app.core.exceptions import DomainError
from app.infrastructure.db.session import engine

settings = get_settings()
logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger("nocturnhaven")


@asynccontextmanager
async def lifespan(_: FastAPI):
    current = get_settings()
    current.validate_production_config()
    if current.is_production and current.admin_password == DEFAULT_ADMIN_PASSWORD:
        logger.warning(
            "ADMIN_PASSWORD masih memakai nilai default; pastikan kata sandi Admin produksi sudah diganti."
        )
    current.proof_dir.mkdir(parents=True, exist_ok=True)
    try:
        yield
    finally:
        engine.dispose()


app = FastAPI(
    title="Nocturn Haven Management System",
    version="1.0.0",
    description="API reservasi dan operasional hotel (MVP).",
    docs_url="/docs" if settings.docs_enabled else None,
    redoc_url="/redoc" if settings.docs_enabled else None,
    openapi_url="/openapi.json" if settings.docs_enabled else None,
    lifespan=lifespan,
)

if settings.effective_trusted_hosts and "*" not in settings.effective_trusted_hosts:
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.effective_trusted_hosts)

if settings.cors_origin_list:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )


@app.middleware("http")
async def attach_request_id(request: Request, call_next):
    request_id = request.headers.get("x-request-id") or uuid4().hex
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    return response


@app.get("/health", tags=["Operasional"])
def liveness() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/v1/health", tags=["Operasional"])
def readiness(factory: SessionFactory, container: ContainerDep) -> JSONResponse:
    try:
        with factory() as session:
            session.execute(text("SELECT 1"))
    except Exception:
        logger.exception("Readiness check gagal mengakses database")
        return JSONResponse(
            status_code=503,
            content={"status": "degraded", "database": "unavailable"},
        )
    try:
        container.settings.proof_dir.mkdir(parents=True, exist_ok=True)
    except OSError:
        logger.exception("Readiness check gagal menyiapkan direktori bukti: %s", container.settings.proof_dir)
        return JSONResponse(
            status_code=503,
            content={"status": "degraded", "database": "ok", "storage": "unavailable"},
        )
    if not os.access(container.settings.proof_dir, os.W_OK):
        logger.error("Direktori bukti tidak dapat ditulisi: %s", container.settings.proof_dir)
        return JSONResponse(
            status_code=503,
            content={"status": "degraded", "database": "ok", "storage": "unwritable"},
        )
    return JSONResponse(
        status_code=200,
        content={
            "status": "ok",
            "database": "ok",
            "storage": "ok",
            "environment": container.settings.environment,
        },
    )


app.include_router(auth.router, prefix="/api/v1")
app.include_router(admin_users.router, prefix="/api/v1")
app.include_router(catalog.router, prefix="/api/v1")
app.include_router(bookings.router, prefix="/api/v1")
app.include_router(payments.router, prefix="/api/v1")
app.include_router(admin_operations.router, prefix="/api/v1")
app.include_router(reports.router, prefix="/api/v1")


def error_response(code: str, message: str, fields: list[dict[str, str]], status: int) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content={"error": {"code": code, "message": message, "fields": fields}},
    )


def localized_validation_message(message: str) -> str:
    """Terjemahkan pesan Pydantic/FastAPI agar seluruh error tampil Bahasa Indonesia."""
    if message.startswith("Value error, "):
        return message.removeprefix("Value error, ")

    lowered = message.lower()
    if lowered.startswith("field required"):
        return "Kolom ini wajib diisi"
    if "valid date" in lowered or "invalid date" in lowered:
        return "Format tanggal tidak valid. Gunakan YYYY-MM-DD"
    if "valid integer" in lowered:
        return "Harus berupa bilangan bulat"
    if "valid string" in lowered:
        return "Harus berupa teks"
    if "extra inputs" in lowered:
        return "Input tidak dikenal"
    if "pattern mismatch" in lowered or "should match pattern" in lowered:
        return "Format tidak sesuai"
    if "not a valid email" in lowered:
        return "Masukkan alamat email yang valid"
    if "greater than 0" in lowered:
        return "Harus lebih dari 0"
    for phrase, label in (
        ("greater than or equal to", "Minimal"),
        ("less than or equal to", "Maksimal"),
        ("at least", "Minimal"),
        ("at most", "Maksimal"),
    ):
        if phrase in lowered:
            number = re.search(r"\d+", message)
            return f"{label} {number.group()}" if number else "Nilai tidak sesuai rentang"
    return "Input tidak valid"


@app.exception_handler(DomainError)
def domain_error_handler(_: Request, exc: DomainError) -> JSONResponse:
    return error_response(exc.code, exc.message, exc.fields, exc.http_status)


@app.exception_handler(RequestValidationError)
def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    fields = []
    for item in exc.errors():
        location = [str(part) for part in item.get("loc", ()) if part not in ("body", "query", "path")]
        fields.append(
            {
                "field": location[-1] if location else "form",
                "message": localized_validation_message(str(item.get("msg", "Input tidak valid"))),
            }
        )
    return error_response(
        "VALIDATION_ERROR",
        "Beberapa input tidak valid. Periksa kembali formulir Anda.",
        fields,
        422,
    )


@app.exception_handler(StarletteHTTPException)
def http_error_handler(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    messages = {401: "Sesi tidak valid. Silakan masuk kembali.", 403: "Akses ditolak.", 404: "Halaman atau data tidak ditemukan."}
    return error_response(
        "HTTP_ERROR",
        messages.get(exc.status_code, str(exc.detail)),
        [],
        exc.status_code,
    )


@app.exception_handler(Exception)
def unexpected_error_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Kesalahan tak terduga pada %s %s", request.method, request.url.path, exc_info=exc)
    return error_response(
        "INTERNAL_ERROR",
        "Terjadi kesalahan pada server. Silakan coba lagi.",
        [],
        500,
    )


# Dependency diekspor agar test dapat meng-override tanpa mengubah kode aplikasi.
__all__ = ["app", "get_container", "get_session_factory"]
