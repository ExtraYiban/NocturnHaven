from __future__ import annotations

import re
from pathlib import Path
from uuid import uuid4

from app.core.exceptions import ValidationError
from app.domain.ports.services import FileStorage

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "pdf"}
SAFE_NAME = re.compile(r"^[0-9a-f]{32}\.(jpg|jpeg|png|pdf)$")


class LocalFileStorage(FileStorage):
    def __init__(self, directory: Path) -> None:
        self.directory = directory
        self.directory.mkdir(parents=True, exist_ok=True)

    def save(self, content: bytes, extension: str) -> str:
        suffix = extension.lower().lstrip(".")
        if suffix not in ALLOWED_EXTENSIONS:
            raise ValidationError("Jenis file harus JPG, PNG, atau PDF")
        name = f"{uuid4().hex}.{suffix}"
        (self.directory / name).write_bytes(content)
        return name

    def read(self, stored_name: str) -> bytes:
        if not SAFE_NAME.fullmatch(stored_name):
            raise ValidationError("Nama file bukti tidak valid")
        path = self.directory / stored_name
        if not path.is_file():
            raise ValidationError("Bukti pembayaran tidak ditemukan")
        return path.read_bytes()
