"""Public, read-only catalog endpoints."""

from datetime import date

from django.db.models import QuerySet
from django.utils import timezone
from rest_framework import serializers, viewsets

from catalog.models import (
    WEEKDAY_FIELDS,
    Category,
    Establishment,
    Neighborhood,
    Promotion,
    is_weekday_number,
)
from catalog.search import NormalizedSearchFilter
from catalog.serializers import (
    CategorySerializer,
    EstablishmentSerializer,
    NeighborhoodSerializer,
    PromotionSerializer,
)

TRUE_PARAMS = frozenset({"1", "true"})


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    pagination_class = None
    lookup_field = "slug"


class NeighborhoodViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Neighborhood.objects.all()
    serializer_class = NeighborhoodSerializer
    pagination_class = None
    lookup_field = "slug"


class EstablishmentViewSet(viewsets.ReadOnlyModelViewSet):
    """Filters: ?search= (name, description; ignores accents), ?category=<slug>,
    ?neighborhood=<slug>.
    """

    serializer_class = EstablishmentSerializer
    lookup_field = "slug"
    filter_backends = [NormalizedSearchFilter]

    def get_queryset(self) -> QuerySet[Establishment]:
        queryset = Establishment.objects.select_related("neighborhood").prefetch_related(
            "categories"
        )
        params = self.request.query_params
        if category := params.get("category"):
            queryset = queryset.filter(categories__slug=category).distinct()
        if neighborhood := params.get("neighborhood"):
            queryset = queryset.filter(neighborhood__slug=neighborhood)
        return queryset


class PromotionViewSet(viewsets.ReadOnlyModelViewSet):
    """Published promotions.

    Filters: ?search= (title, description and establishment, ignoring accents),
    ?category=<slug>, ?neighborhood=<slug>, ?establishment=<slug>,
    ?available_today=true (valid today, on today's weekday, in the region's time zone),
    ?on=YYYY-MM-DD (valid on that date: period and weekday),
    ?weekday=0..6 (runs on that weekday, 0 = Monday).
    """

    serializer_class = PromotionSerializer
    filter_backends = [NormalizedSearchFilter]

    def get_queryset(self) -> QuerySet[Promotion]:
        today = timezone.localdate()
        queryset = Promotion.objects.published(today).select_related("establishment__neighborhood")
        params = self.request.query_params
        if params.get("available_today", "").lower() in TRUE_PARAMS:
            queryset = queryset.available_on(today)
        if on := params.get("on"):
            queryset = queryset.available_on(_parse_date(on))
        if weekday := params.get("weekday"):
            queryset = queryset.filter(**{WEEKDAY_FIELDS[_parse_weekday(weekday)]: True})
        if category := params.get("category"):
            queryset = queryset.filter(establishment__categories__slug=category).distinct()
        if neighborhood := params.get("neighborhood"):
            queryset = queryset.filter(establishment__neighborhood__slug=neighborhood)
        if establishment := params.get("establishment"):
            queryset = queryset.filter(establishment__slug=establishment)
        return queryset


def _parse_date(value: str) -> date:
    try:
        return date.fromisoformat(value)
    except ValueError as error:
        raise serializers.ValidationError(
            {"on": "Informe a data no formato AAAA-MM-DD."}
        ) from error


def _parse_weekday(value: str) -> int:
    weekday = int(value) if value.isdigit() else None
    if not is_weekday_number(weekday):
        raise serializers.ValidationError(
            {"weekday": "Use um número de 0 (segunda) a 6 (domingo)."}
        )
    return weekday
