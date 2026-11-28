from __future__ import annotations

import operator
from collections.abc import Iterable
from datetime import date
from functools import reduce

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import F, Q
from django.utils import timezone

from catalog.schedule import has_valid_day
from catalog.search import search_text
from catalog.slugs import AutoSlugModel

WEEKDAY_FIELDS = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
WEEKDAY_LABELS = ("segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo")
NO_VALID_DAY_MESSAGE = "O período escolhido não inclui nenhum dos dias da semana marcados."


def is_weekday_number(value: object) -> bool:
    """Python weekday numbers: 0 = Monday ... 6 = Sunday (bool is not accepted as int)."""
    return isinstance(value, int) and not isinstance(value, bool) and 0 <= value <= 6


class Category(AutoSlugModel):
    name = models.CharField("nome", max_length=50, unique=True)
    slug = models.SlugField(max_length=60, unique=True, blank=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "categoria"
        verbose_name_plural = "categorias"

    def __str__(self) -> str:
        return self.name


class Neighborhood(AutoSlugModel):
    name = models.CharField("nome", max_length=80, unique=True)
    slug = models.SlugField(max_length=90, unique=True, blank=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "bairro"
        verbose_name_plural = "bairros"

    def __str__(self) -> str:
        return self.name


class Establishment(AutoSlugModel):
    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="establishment",
        verbose_name="responsável",
    )
    name = models.CharField("nome", max_length=100)
    slug = models.SlugField(max_length=120, unique=True, blank=True)
    description = models.TextField("descrição", blank=True)
    address = models.CharField("endereço", max_length=255)
    neighborhood = models.ForeignKey(
        Neighborhood,
        on_delete=models.PROTECT,
        related_name="establishments",
        verbose_name="bairro",
    )
    categories = models.ManyToManyField(
        Category, related_name="establishments", verbose_name="categorias"
    )
    phone = models.CharField("telefone", max_length=20, blank=True)
    whatsapp = models.CharField("WhatsApp", max_length=20, blank=True)
    instagram = models.CharField("Instagram", max_length=30, blank=True)
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
        validators=[MinValueValidator(-90), MaxValueValidator(90)],
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
        validators=[MinValueValidator(-180), MaxValueValidator(180)],
    )
    search_text = models.TextField(editable=False, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "estabelecimento"
        verbose_name_plural = "estabelecimentos"
        constraints = [
            models.CheckConstraint(
                condition=Q(latitude__isnull=True, longitude__isnull=True)
                | Q(latitude__isnull=False, longitude__isnull=False),
                name="establishment_coordinates_both_or_none",
                violation_error_message="Informe latitude e longitude juntas.",
            ),
        ]

    def __str__(self) -> str:
        return self.name

    def save(self, *args, **kwargs) -> None:
        self.search_text = search_text(self.name, self.description)
        _include_search_text(kwargs)
        super().save(*args, **kwargs)
        # Promotions are found by their establishment's name too.
        promotions = list(self.promotions.all())
        for promotion in promotions:
            promotion.search_text = promotion.build_search_text(self.name)
        Promotion.objects.bulk_update(promotions, ["search_text"])


def _include_search_text(save_kwargs: dict) -> None:
    """A save limited to some fields must still store the recomputed search text."""
    update_fields = save_kwargs.get("update_fields")
    if update_fields is not None:
        save_kwargs["update_fields"] = {*update_fields, "search_text"}


class PromotionQuerySet(models.QuerySet["Promotion"]):
    def published(self, on: date) -> PromotionQuerySet:
        """Active promotions that have not ended by `on` (upcoming ones included)."""
        return self.filter(is_active=True).filter(Q(ends_on__isnull=True) | Q(ends_on__gte=on))

    def available_on(self, on: date) -> PromotionQuerySet:
        """Promotions a customer can actually use on `on`."""
        return self.published(on).filter(starts_on__lte=on, **{WEEKDAY_FIELDS[on.weekday()]: True})


def _any_weekday_selected() -> Q:
    return reduce(operator.or_, (Q(**{field: True}) for field in WEEKDAY_FIELDS))


class Promotion(models.Model):
    establishment = models.ForeignKey(
        Establishment,
        on_delete=models.CASCADE,
        related_name="promotions",
        verbose_name="estabelecimento",
    )
    title = models.CharField("título", max_length=80)
    description = models.TextField("descrição", blank=True)
    regular_price = models.DecimalField(
        "preço normal",
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )
    promo_price = models.DecimalField(
        "preço promocional",
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )
    starts_on = models.DateField("início", default=timezone.localdate)
    ends_on = models.DateField("fim", null=True, blank=True)
    monday = models.BooleanField(WEEKDAY_LABELS[0], default=True)
    tuesday = models.BooleanField(WEEKDAY_LABELS[1], default=True)
    wednesday = models.BooleanField(WEEKDAY_LABELS[2], default=True)
    thursday = models.BooleanField(WEEKDAY_LABELS[3], default=True)
    friday = models.BooleanField(WEEKDAY_LABELS[4], default=True)
    saturday = models.BooleanField(WEEKDAY_LABELS[5], default=True)
    sunday = models.BooleanField(WEEKDAY_LABELS[6], default=True)
    is_active = models.BooleanField("ativa", default=True)
    search_text = models.TextField(editable=False, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = PromotionQuerySet.as_manager()

    class Meta:
        ordering = ["-created_at", "-id"]
        verbose_name = "promoção"
        verbose_name_plural = "promoções"
        constraints = [
            models.CheckConstraint(
                condition=Q(ends_on__isnull=True) | Q(ends_on__gte=F("starts_on")),
                name="promotion_ends_on_or_after_start",
                violation_error_message="A data de fim não pode ser anterior à de início.",
            ),
            models.CheckConstraint(
                condition=Q(regular_price__isnull=True)
                | Q(promo_price__isnull=True)
                | Q(promo_price__lt=F("regular_price")),
                name="promotion_price_below_regular",
                violation_error_message="O preço promocional deve ser menor que o normal.",
            ),
            models.CheckConstraint(
                condition=_any_weekday_selected(),
                name="promotion_has_weekday",
                violation_error_message="Selecione pelo menos um dia da semana.",
            ),
        ]

    def __str__(self) -> str:
        return self.title

    def save(self, *args, **kwargs) -> None:
        self.search_text = self.build_search_text(self.establishment.name)
        _include_search_text(kwargs)
        super().save(*args, **kwargs)

    def clean(self) -> None:
        if not has_valid_day(self.starts_on, self.ends_on, self.weekdays):
            raise ValidationError(NO_VALID_DAY_MESSAGE)

    def build_search_text(self, establishment_name: str) -> str:
        return search_text(self.title, self.description, establishment_name)

    @property
    def weekdays(self) -> list[int]:
        """Selected days as Python weekday numbers (0 = Monday ... 6 = Sunday)."""
        return [index for index, field in enumerate(WEEKDAY_FIELDS) if getattr(self, field)]

    def set_weekdays(self, days: Iterable[int]) -> None:
        selected = set(days)
        for index, field in enumerate(WEEKDAY_FIELDS):
            setattr(self, field, index in selected)
