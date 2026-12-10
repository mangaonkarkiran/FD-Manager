from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def to_camel(value: str) -> str:
    first, *rest = value.split("_")
    return first + "".join(part.capitalize() for part in rest)


def normalize_email(value: str) -> str:
    normalized = value.strip().lower()
    local, separator, domain = normalized.rpartition("@")
    if (
        not separator
        or not local
        or "." not in domain
        or domain.startswith(".")
        or domain.endswith(".")
        or any(character.isspace() for character in normalized)
    ):
        raise ValueError("Enter a valid email address.")
    return normalized


class RegisterRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    full_name: str = Field(min_length=1, max_length=120)
    username: str = Field(min_length=3, max_length=32, pattern=r"^[a-zA-Z0-9_.-]+$")
    email: str = Field(min_length=6, max_length=254)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("username")
    @classmethod
    def normalize_username(cls, value: str) -> str:
        return value.lower()

    @field_validator("full_name")
    @classmethod
    def normalize_full_name(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Enter your full name.")
        return normalized

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return normalize_email(value)


class LoginRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    username: str = Field(min_length=1, max_length=32)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("username")
    @classmethod
    def normalize_username(cls, value: str) -> str:
        return value.strip().lower()


class PasswordResetRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    email: str = Field(min_length=6, max_length=254)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return normalize_email(value)


class PasswordResetConfirm(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    token: str = Field(min_length=20, max_length=200)
    password: str = Field(min_length=8, max_length=128)


class DepositFields(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        str_strip_whitespace=True,
    )

    institution: str = Field(min_length=1, max_length=120)
    customer_name: str = Field(min_length=1, max_length=120)
    kind: Literal["Fixed deposit"] = "Fixed deposit"
    principal: Decimal = Field(ge=1000, le=100_000_000, max_digits=14, decimal_places=2)
    annual_rate: Decimal = Field(ge=0.1, le=20, max_digits=5, decimal_places=2)
    start_date: date
    maturity_date: date
    account_number: str = Field(min_length=1, max_length=32)
    has_nominee: bool = False
    nominee_name: str | None = Field(default=None, max_length=120)
    auto_renew: bool = False
    status: Literal["Active", "Matured"] = "Active"

    @model_validator(mode="after")
    def validate_deposit(self) -> "DepositFields":
        if self.maturity_date <= self.start_date:
            raise ValueError("Maturity date must be after the start date.")
        if self.has_nominee and not (self.nominee_name or "").strip():
            raise ValueError("Nominee name is required when a nominee is selected.")
        if not self.has_nominee:
            self.nominee_name = None
        elif self.nominee_name is not None:
            self.nominee_name = self.nominee_name.strip()
        return self


class DepositCreate(DepositFields):
    pass


class DepositUpdate(DepositFields):
    pass


class DepositImportRequest(BaseModel):
    deposits: list[DepositCreate] = Field(min_length=1, max_length=500)


class DepositResponse(DepositFields):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )

    id: str
    created_at: datetime
    updated_at: datetime
