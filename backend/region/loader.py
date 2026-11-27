"""Loads a region pack: the neighborhoods, categories, establishments and promotions of one city.

A pack is a `data.json` file (see backend/regions/example/). Loading is all-or-nothing and
idempotent: establishments are matched by their owner's username, and their promotions are
replaced by the ones in the pack, so loading again restores the pack's state.
"""

import json
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import NON_FIELD_ERRORS, ValidationError
from django.db import models, transaction

from accounts.models import User
from catalog.models import (
    Category,
    Establishment,
    Neighborhood,
    Promotion,
    is_weekday_number,
)

PACK_FILE = "data.json"
PACK_KEYS = {"neighborhoods", "categories", "establishments"}
ESTABLISHMENT_KEYS = {
    "owner",
    "name",
    "description",
    "address",
    "neighborhood",
    "categories",
    "phone",
    "whatsapp",
    "instagram",
    "latitude",
    "longitude",
    "promotions",
}
OWNER_KEYS = {"username", "email"}
PROMOTION_KEYS = {
    "title",
    "description",
    "regular_price",
    "promo_price",
    "weekdays",
    "starts_offset_days",
    "ends_offset_days",
    "is_active",
}


class RegionPackError(Exception):
    """The pack is unreadable or invalid; the message says where."""


@dataclass(frozen=True)
class LoadSummary:
    neighborhoods: int
    categories: int
    establishments: int
    promotions: int


def load_region_pack(path: Path, *, today: date, merchant_password: str | None) -> LoadSummary:
    data = _read_pack(path)
    _check_keys(data, PACK_KEYS, "pack", required=PACK_KEYS)
    if merchant_password is not None:
        _validate_merchant_password(merchant_password)

    with transaction.atomic():
        neighborhoods = _load_names(Neighborhood, data["neighborhoods"], "neighborhoods")
        categories = _load_names(Category, data["categories"], "categories")
        loader = _EstablishmentLoader(neighborhoods, categories, today, merchant_password)
        establishments = _as_list(data["establishments"], "establishments")
        promotions = sum(
            loader.load(item, f"establishments[{index}]")
            for index, item in enumerate(establishments)
        )

    return LoadSummary(
        neighborhoods=len(neighborhoods),
        categories=len(categories),
        establishments=len(establishments),
        promotions=promotions,
    )


def _read_pack(path: Path) -> dict[str, Any]:
    file = path / PACK_FILE if path.is_dir() else path
    try:
        data = json.loads(file.read_text(encoding="utf-8"))
    except FileNotFoundError as error:
        raise RegionPackError(f"Arquivo não encontrado: {file}") from error
    except json.JSONDecodeError as error:
        raise RegionPackError(f"{file} não é um JSON válido: {error}") from error
    if not isinstance(data, dict):
        raise RegionPackError(f"{file} precisa conter um objeto JSON.")
    return data


def _validate_merchant_password(password: str) -> None:
    try:
        validate_password(password)
    except ValidationError as error:
        raise RegionPackError(f"DEMO_MERCHANT_PASSWORD: {' '.join(error.messages)}") from error


def _load_names[M: models.Model](model: type[M], raw: Any, context: str) -> dict[str, M]:
    names = _as_list(raw, context)
    loaded: dict[str, M] = {}
    for index, name in enumerate(names):
        if not isinstance(name, str) or not name.strip():
            raise RegionPackError(f"{context}[{index}]: informe um nome não vazio.")
        if name in loaded:
            raise RegionPackError(f"{context}[{index}]: nome repetido {name!r}.")
        loaded[name], _ = model._default_manager.get_or_create(name=name)
    return loaded


class _EstablishmentLoader:
    def __init__(
        self,
        neighborhoods: dict[str, Neighborhood],
        categories: dict[str, Category],
        today: date,
        merchant_password: str | None,
    ) -> None:
        self.neighborhoods = neighborhoods
        self.categories = categories
        self.today = today
        self.merchant_password = merchant_password

    def load(self, item: Any, context: str) -> int:
        """Creates or updates one establishment and replaces its promotions."""
        item = _as_dict(item, context)
        _check_keys(
            item,
            ESTABLISHMENT_KEYS,
            context,
            required={"owner", "name", "address", "neighborhood", "categories"},
        )
        owner = self._load_owner(item["owner"], f"{context}.owner")

        establishment = Establishment.objects.filter(owner=owner).first() or Establishment(
            owner=owner
        )
        establishment.name = item["name"]
        establishment.address = item["address"]
        establishment.description = item.get("description", "")
        establishment.phone = item.get("phone", "")
        establishment.whatsapp = item.get("whatsapp", "")
        establishment.instagram = item.get("instagram", "")
        establishment.latitude = _decimal_or_none(item.get("latitude"), f"{context}.latitude")
        establishment.longitude = _decimal_or_none(item.get("longitude"), f"{context}.longitude")
        establishment.neighborhood = _lookup(
            self.neighborhoods, item.get("neighborhood"), f"{context}.neighborhood"
        )
        categories = [
            _lookup(self.categories, name, f"{context}.categories[{index}]")
            for index, name in enumerate(_as_list(item.get("categories"), f"{context}.categories"))
        ]
        if not categories:
            raise RegionPackError(f"{context}.categories: informe ao menos uma categoria.")
        _save(establishment, context, exclude=["slug"])
        establishment.categories.set(categories)

        establishment.promotions.all().delete()
        promotions = _as_list(item.get("promotions", []), f"{context}.promotions")
        for index, raw in enumerate(promotions):
            self._load_promotion(establishment, raw, f"{context}.promotions[{index}]")
        return len(promotions)

    def _load_owner(self, raw: Any, context: str) -> User:
        raw = _as_dict(raw, context)
        _check_keys(raw, OWNER_KEYS, context, required=OWNER_KEYS)
        user = User.objects.filter(username=raw["username"]).first()
        created = user is None
        if user is None:
            user = User(username=raw["username"])
        user.email = raw["email"]
        if self.merchant_password is not None:
            user.set_password(self.merchant_password)
        elif created:
            user.set_unusable_password()
        _save(user, context)
        return user

    def _load_promotion(self, establishment: Establishment, raw: Any, context: str) -> None:
        raw = _as_dict(raw, context)
        _check_keys(raw, PROMOTION_KEYS, context, required={"title"})
        starts_on = self.today + timedelta(
            days=_int(raw.get("starts_offset_days", 0), f"{context}.starts_offset_days")
        )
        ends_offset = raw.get("ends_offset_days")
        promotion = Promotion(
            establishment=establishment,
            title=raw["title"],
            description=raw.get("description", ""),
            regular_price=_decimal_or_none(raw.get("regular_price"), f"{context}.regular_price"),
            promo_price=_decimal_or_none(raw.get("promo_price"), f"{context}.promo_price"),
            starts_on=starts_on,
            ends_on=None
            if ends_offset is None
            else self.today + timedelta(days=_int(ends_offset, f"{context}.ends_offset_days")),
            is_active=_bool(raw.get("is_active", True), f"{context}.is_active"),
        )
        promotion.set_weekdays(
            _weekdays(raw.get("weekdays", list(range(7))), f"{context}.weekdays")
        )
        _save(promotion, context)


def _save(instance: models.Model, context: str, exclude: list[str] | None = None) -> None:
    """Validates with the model's own rules (fields and constraints) before saving."""
    try:
        instance.full_clean(exclude=exclude)
    except ValidationError as error:
        details = "; ".join(
            " ".join(messages) if field == NON_FIELD_ERRORS else f"{field}: {' '.join(messages)}"
            for field, messages in error.message_dict.items()
        )
        raise RegionPackError(f"{context}: {details}") from error
    instance.save()


def _check_keys(
    data: dict[str, Any], allowed: set[str], context: str, *, required: set[str]
) -> None:
    if unknown := sorted(data.keys() - allowed):
        raise RegionPackError(f"{context}: chaves desconhecidas {unknown}.")
    if missing := sorted(required - data.keys()):
        raise RegionPackError(f"{context}: chaves obrigatórias ausentes {missing}.")


def _lookup[T](options: dict[str, T], name: Any, context: str) -> T:
    if not isinstance(name, str) or name not in options:
        raise RegionPackError(f"{context}: {name!r} não foi declarado no pacote.")
    return options[name]


def _as_list(value: Any, context: str) -> list[Any]:
    if not isinstance(value, list):
        raise RegionPackError(f"{context}: esperava uma lista.")
    return value


def _as_dict(value: Any, context: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise RegionPackError(f"{context}: esperava um objeto.")
    return value


def _int(value: Any, context: str) -> int:
    if not isinstance(value, int) or isinstance(value, bool):
        raise RegionPackError(f"{context}: esperava um número inteiro.")
    return value


def _bool(value: Any, context: str) -> bool:
    if not isinstance(value, bool):
        raise RegionPackError(f"{context}: esperava true ou false.")
    return value


def _decimal_or_none(value: Any, context: str) -> Decimal | None:
    if value is None:
        return None
    if not isinstance(value, str):
        raise RegionPackError(f'{context}: escreva números como texto, por exemplo "19.90".')
    try:
        return Decimal(value)
    except InvalidOperation as error:
        raise RegionPackError(f"{context}: {value!r} não é um número.") from error


def _weekdays(value: Any, context: str) -> list[int]:
    days = _as_list(value, context)
    if not days or not all(is_weekday_number(day) for day in days):
        raise RegionPackError(f"{context}: use números de 0 (segunda) a 6 (domingo).")
    return days
