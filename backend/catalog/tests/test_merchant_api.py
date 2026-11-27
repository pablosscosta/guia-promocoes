from collections.abc import Callable

import pytest
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User
from catalog.models import Category, Establishment, Promotion

pytestmark = pytest.mark.django_db

ESTABLISHMENT_URL = "/api/merchant/establishment/"
PROMOTIONS_URL = "/api/merchant/promotions/"


class TestAccess:
    @pytest.mark.parametrize("url", [ESTABLISHMENT_URL, PROMOTIONS_URL])
    def test_anonymous_is_unauthorized(self, api_client: APIClient, url: str) -> None:
        assert api_client.get(url).status_code == status.HTTP_401_UNAUTHORIZED

    @pytest.mark.parametrize("url", [ESTABLISHMENT_URL, PROMOTIONS_URL])
    def test_user_without_establishment_is_forbidden(
        self,
        authenticate: Callable[[User], APIClient],
        make_user: Callable[..., User],
        url: str,
    ) -> None:
        staff = make_user(is_staff=True)

        assert authenticate(staff).get(url).status_code == status.HTTP_403_FORBIDDEN


class TestMyEstablishment:
    def test_returns_own_establishment(
        self, authenticate: Callable[[User], APIClient], merchant: User
    ) -> None:
        body = authenticate(merchant).get(ESTABLISHMENT_URL).json()

        assert body["slug"] == merchant.establishment.slug

    def test_partial_update(
        self, authenticate: Callable[[User], APIClient], merchant: User
    ) -> None:
        response = authenticate(merchant).patch(
            ESTABLISHMENT_URL,
            {"description": "Música ao vivo", "instagram": "@bardaorla"},
            format="json",
        )

        assert response.status_code == status.HTTP_200_OK
        merchant.establishment.refresh_from_db()
        assert merchant.establishment.description == "Música ao vivo"
        assert merchant.establishment.instagram == "bardaorla"

    def test_requires_at_least_one_category(
        self, authenticate: Callable[[User], APIClient], merchant: User
    ) -> None:
        response = authenticate(merchant).patch(
            ESTABLISHMENT_URL, {"categories": []}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "categories" in response.json()

    def test_coordinates_must_come_together(
        self, authenticate: Callable[[User], APIClient], merchant: User
    ) -> None:
        response = authenticate(merchant).patch(
            ESTABLISHMENT_URL, {"latitude": "-2.4431"}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "longitude" in response.json()

    def test_can_change_categories(
        self, authenticate: Callable[[User], APIClient], merchant: User
    ) -> None:
        pizzeria = Category.objects.create(name="Pizzarias")

        response = authenticate(merchant).patch(
            ESTABLISHMENT_URL, {"categories": [pizzeria.id]}, format="json"
        )

        assert response.status_code == status.HTTP_200_OK
        assert [c["slug"] for c in response.json()["categories"]] == ["pizzarias"]


class TestMyPromotions:
    def test_create_assigns_own_establishment(
        self, authenticate: Callable[[User], APIClient], merchant: User
    ) -> None:
        response = authenticate(merchant).post(
            PROMOTIONS_URL,
            {"title": "Happy hour", "promo_price": "9.90", "weekdays": [3, 4]},
            format="json",
        )

        assert response.status_code == status.HTTP_201_CREATED
        promotion = Promotion.objects.get(id=response.json()["id"])
        assert promotion.establishment == merchant.establishment
        assert promotion.weekdays == [3, 4]

    def test_cannot_create_promotion_for_another_establishment(
        self,
        authenticate: Callable[[User], APIClient],
        merchant: User,
        make_establishment: Callable[..., Establishment],
    ) -> None:
        other = make_establishment()

        response = authenticate(merchant).post(
            PROMOTIONS_URL, {"title": "Falsa", "establishment": other.id}, format="json"
        )

        assert response.status_code == status.HTTP_201_CREATED
        assert not other.promotions.exists()
        assert merchant.establishment.promotions.count() == 1

    def test_lists_only_own_promotions(
        self,
        authenticate: Callable[[User], APIClient],
        merchant: User,
        make_promotion: Callable[..., Promotion],
    ) -> None:
        own = make_promotion(establishment=merchant.establishment, is_active=False)
        make_promotion()

        body = authenticate(merchant).get(PROMOTIONS_URL).json()

        assert [item["id"] for item in body["results"]] == [own.id]

    @pytest.mark.parametrize("method", ["patch", "delete"])
    def test_cannot_touch_another_establishments_promotion(
        self,
        authenticate: Callable[[User], APIClient],
        merchant: User,
        make_promotion: Callable[..., Promotion],
        method: str,
    ) -> None:
        foreign = make_promotion(title="Original")
        client = authenticate(merchant)

        response = getattr(client, method)(
            f"{PROMOTIONS_URL}{foreign.id}/", {"title": "Alterada"}, format="json"
        )

        assert response.status_code == status.HTTP_404_NOT_FOUND
        foreign.refresh_from_db()
        assert foreign.title == "Original"

    def test_delete_own_promotion(
        self,
        authenticate: Callable[[User], APIClient],
        merchant: User,
        make_promotion: Callable[..., Promotion],
    ) -> None:
        own = make_promotion(establishment=merchant.establishment)

        response = authenticate(merchant).delete(f"{PROMOTIONS_URL}{own.id}/")

        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert not Promotion.objects.filter(id=own.id).exists()

    @pytest.mark.parametrize(
        ("payload", "field"),
        [
            ({"regular_price": "20.00", "promo_price": "25.00"}, "promo_price"),
            ({"starts_on": "2026-05-10", "ends_on": "2026-05-01"}, "ends_on"),
            ({"weekdays": []}, "weekdays"),
            ({"weekdays": [7]}, "weekdays"),
            ({"weekdays": "segunda"}, "weekdays"),
            ({"promo_price": "-1.00"}, "promo_price"),
        ],
    )
    def test_rejects_invalid_promotion(
        self,
        authenticate: Callable[[User], APIClient],
        merchant: User,
        payload: dict[str, object],
        field: str,
    ) -> None:
        response = authenticate(merchant).post(
            PROMOTIONS_URL, {"title": "Inválida", **payload}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert field in response.json()

    def test_partial_update_validates_against_stored_values(
        self,
        authenticate: Callable[[User], APIClient],
        merchant: User,
        make_promotion: Callable[..., Promotion],
    ) -> None:
        own = make_promotion(
            establishment=merchant.establishment, regular_price="20.00", promo_price="15.00"
        )

        response = authenticate(merchant).patch(
            f"{PROMOTIONS_URL}{own.id}/", {"promo_price": "22.00"}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "promo_price" in response.json()
