"""Endpoints for a merchant to manage their own establishment and promotions."""

from django.db.models import QuerySet
from rest_framework import generics, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.serializers import BaseSerializer

from catalog.models import Establishment, Promotion
from catalog.permissions import IsMerchant
from catalog.serializers import EstablishmentWriteSerializer, MerchantPromotionSerializer


class MyEstablishmentView(generics.RetrieveUpdateAPIView):
    serializer_class = EstablishmentWriteSerializer
    permission_classes = [IsAuthenticated, IsMerchant]

    def get_object(self) -> Establishment:
        return self.request.user.establishment


class MyPromotionViewSet(viewsets.ModelViewSet):
    """Scoped to the user's establishment: other establishments' promotions answer 404."""

    serializer_class = MerchantPromotionSerializer
    permission_classes = [IsAuthenticated, IsMerchant]

    def get_queryset(self) -> QuerySet[Promotion]:
        return Promotion.objects.filter(establishment__owner=self.request.user)

    def perform_create(self, serializer: BaseSerializer) -> None:
        serializer.save(establishment=self.request.user.establishment)
