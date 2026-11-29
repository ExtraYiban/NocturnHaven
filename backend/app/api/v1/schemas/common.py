"""Skema umum dan penerjemah entitas -> respons API."""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict, Field

T = TypeVar("T")


class ErrorField(BaseModel):
    field: str
    message: str


class ErrorBody(BaseModel):
    code: str
    message: str
    fields: list[ErrorField] = Field(default_factory=list)


class ErrorResponse(BaseModel):
    error: ErrorBody


class Page(BaseModel, Generic[T]):
    items: list[T]
    page: int
    page_size: int
    total: int
    total_pages: int


def page_of(items: list[T], page: int, page_size: int, total: int) -> Page[T]:
    pages = (total + page_size - 1) // page_size
    return Page(items=items, page=page, page_size=page_size, total=total, total_pages=pages)


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class DateRangeIn(BaseModel):
    check_in: date
    check_out: date
    guests: int = Field(ge=1)


class MoneyOut(BaseModel):
    amount: Decimal
    currency: str = "IDR"
