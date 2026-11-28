"""Public, read-only catalog endpoints."""

from django.db.models import QuerySet
from django.utils import timezone
from rest_framework import viewsets

from catalog.models import Category, Establishment, Neighborhood, Promotion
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
    ?available_today=true (valid today, on today's weekday, in the region's time zone).
    """

    serializer_class = PromotionSerializer
    filter_backends = [NormalizedSearchFilter]

    def get_queryset(self) -> QuerySet[Promotion]:
        today = timezone.localdate()
        queryset = Promotion.objects.published(today).select_related("establishment__neighborhood")
        params = self.request.query_params
        if params.get("available_today", "").lower() in TRUE_PARAMS:
            queryset = queryset.available_on(today)
        if category := params.get("category"):
            queryset = queryset.filter(establishment__categories__slug=category).distinct()
        if neighborhood := params.get("neighborhood"):
            queryset = queryset.filter(establishment__neighborhood__slug=neighborhood)
        if establishment := params.get("establishment"):
            queryset = queryset.filter(establishment__slug=establishment)
        return queryset
