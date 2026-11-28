from datetime import date
from decimal import Decimal
from typing import Any

from django.utils import timezone
from rest_framework import serializers

from catalog.models import (
    NO_VALID_DAY_MESSAGE,
    WEEKDAY_FIELDS,
    Category,
    Establishment,
    Neighborhood,
    Promotion,
    is_weekday_number,
)
from catalog.schedule import has_valid_day


def _current_value(
    serializer: serializers.ModelSerializer, attrs: dict[str, Any], field: str
) -> Any:
    """Value after this write: the submitted one, else the stored one (partial updates)."""
    if field in attrs:
        return attrs[field]
    return getattr(serializer.instance, field, None)


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug"]


class NeighborhoodSerializer(serializers.ModelSerializer):
    class Meta:
        model = Neighborhood
        fields = ["id", "name", "slug"]


class EstablishmentSerializer(serializers.ModelSerializer):
    neighborhood = NeighborhoodSerializer(read_only=True)
    categories = CategorySerializer(many=True, read_only=True)

    class Meta:
        model = Establishment
        fields = [
            "id",
            "slug",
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
        ]
        read_only_fields = fields


class EstablishmentWriteSerializer(serializers.ModelSerializer):
    """Input for merchants: relations by id. Responses use the public representation."""

    categories = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Category.objects.all(), allow_empty=False
    )

    class Meta:
        model = Establishment
        fields = [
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
        ]

    def validate_instagram(self, value: str) -> str:
        return value.strip().lstrip("@")

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        latitude = _current_value(self, attrs, "latitude")
        longitude = _current_value(self, attrs, "longitude")
        if (latitude is None) != (longitude is None):
            raise serializers.ValidationError({"longitude": "Informe latitude e longitude juntas."})
        return attrs

    def to_representation(self, instance: Establishment) -> dict[str, Any]:
        return EstablishmentSerializer(instance, context=self.context).data


class WeekdaysField(serializers.Field):
    """Maps the seven boolean columns to a list of weekday numbers (0 = Monday ... 6 = Sunday)."""

    default_error_messages = {
        "invalid": "Informe uma lista de dias da semana de 0 (segunda) a 6 (domingo).",
        "empty": "Selecione pelo menos um dia da semana.",
    }

    def __init__(self, **kwargs: Any) -> None:
        kwargs["source"] = "*"
        super().__init__(**kwargs)

    def to_representation(self, value: Promotion) -> list[int]:
        return value.weekdays

    def to_internal_value(self, data: Any) -> dict[str, bool]:
        if not isinstance(data, list) or not all(is_weekday_number(day) for day in data):
            self.fail("invalid")
        if not data:
            self.fail("empty")
        return {field: index in data for index, field in enumerate(WEEKDAY_FIELDS)}


class EstablishmentSummarySerializer(serializers.ModelSerializer):
    neighborhood = serializers.CharField(source="neighborhood.name", read_only=True)

    class Meta:
        model = Establishment
        fields = ["slug", "name", "neighborhood"]
        read_only_fields = fields


PROMOTION_FIELDS = [
    "id",
    "title",
    "description",
    "regular_price",
    "promo_price",
    "starts_on",
    "ends_on",
    "weekdays",
]


class PromotionSerializer(serializers.ModelSerializer):
    weekdays = WeekdaysField(read_only=True)
    establishment = EstablishmentSummarySerializer(read_only=True)

    class Meta:
        model = Promotion
        fields = [*PROMOTION_FIELDS, "establishment"]
        read_only_fields = fields


class MerchantPromotionSerializer(serializers.ModelSerializer):
    """Promotion as edited by its own establishment; the establishment comes from the user."""

    weekdays = WeekdaysField(required=False)

    class Meta:
        model = Promotion
        fields = [*PROMOTION_FIELDS, "is_active", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        starts_on: date = _current_value(self, attrs, "starts_on") or timezone.localdate()
        ends_on: date | None = _current_value(self, attrs, "ends_on")
        if ends_on is not None and ends_on < starts_on:
            raise serializers.ValidationError(
                {"ends_on": "A data de fim não pode ser anterior à de início."}
            )

        weekdays = [
            index
            for index, field in enumerate(WEEKDAY_FIELDS)
            if _current_value(self, attrs, field) is not False
        ]
        if not has_valid_day(starts_on, ends_on, weekdays):
            raise serializers.ValidationError({"weekdays": NO_VALID_DAY_MESSAGE})

        regular_price: Decimal | None = _current_value(self, attrs, "regular_price")
        promo_price: Decimal | None = _current_value(self, attrs, "promo_price")
        if regular_price is not None and promo_price is not None and promo_price >= regular_price:
            raise serializers.ValidationError(
                {"promo_price": "O preço promocional deve ser menor que o normal."}
            )
        return attrs
