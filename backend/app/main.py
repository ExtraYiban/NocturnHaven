"""Aplikasi FastAPI: satu origin dengan Next.js, format error seragam."""

from __future__ import annotations

import re

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.v1.deps import get_container, get_session_factory
from app.api.v1.routers import (
    admin_operations,
    admin_users,
    auth,
    bookings,
    catalog,
    payments,
    reports,
)
from app.core.exceptions import DomainError

app = FastAPI(
    title="Nocturn Haven Management System",
    version="1.0.0",
    description="API reservasi dan operasional hotel (MVP).",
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
def unexpected_error_handler(_: Request, exc: Exception) -> JSONResponse:
    return error_response(
        "INTERNAL_ERROR",
        "Terjadi kesalahan pada server. Silakan coba lagi.",
        [],
        500,
    )


# Dependency diekspor agar test dapat meng-override tanpa mengubah kode aplikasi.
__all__ = ["app", "get_container", "get_session_factory"]
