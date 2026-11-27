from django.urls import include, path
from rest_framework import routers

from catalog.merchant_views import MyEstablishmentView, MyPromotionViewSet
from catalog.views import (
    CategoryViewSet,
    EstablishmentViewSet,
    NeighborhoodViewSet,
    PromotionViewSet,
)

public_router = routers.DefaultRouter()
public_router.register("categories", CategoryViewSet)
public_router.register("neighborhoods", NeighborhoodViewSet)
public_router.register("establishments", EstablishmentViewSet, basename="establishment")
public_router.register("promotions", PromotionViewSet, basename="promotion")

merchant_router = routers.SimpleRouter()
merchant_router.register("promotions", MyPromotionViewSet, basename="merchant-promotion")

urlpatterns = [
    path("merchant/establishment/", MyEstablishmentView.as_view(), name="merchant-establishment"),
    path("merchant/", include(merchant_router.urls)),
    path("", include(public_router.urls)),
]
