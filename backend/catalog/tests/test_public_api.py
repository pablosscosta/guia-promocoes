from collections.abc import Callable
from datetime import timedelta

import pytest
from django.utils import timezone
from pytest_django import DjangoAssertNumQueries
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User
from catalog.models import Category, Establishment, Neighborhood, Promotion

pytestmark = pytest.mark.django_db


class TestCategoriesAndNeighborhoods:
    @pytest.mark.parametrize("url", ["/api/categories/", "/api/neighborhoods/"])
    def test_are_listed_without_pagination(
        self, api_client: APIClient, url: str, category: Category, neighborhood: Neighborhood
    ) -> None:
        response = api_client.get(url)

        assert response.status_code == status.HTTP_200_OK
        assert isinstance(response.json(), list)
        assert len(response.json()) == 1

    def test_anonymous_cannot_create_category(self, api_client: APIClient) -> None:
        response = api_client.post("/api/categories/", {"name": "Spam"}, format="json")

        assert response.status_code == status.HTTP_401_UNAUTHORIZED
        assert not Category.objects.exists()

    def test_merchant_cannot_create_category_either(
        self, authenticate: Callable[[User], APIClient], merchant: User
    ) -> None:
        response = authenticate(merchant).post("/api/categories/", {"name": "Spam"}, format="json")

        assert response.status_code == status.HTTP_405_METHOD_NOT_ALLOWED


class TestEstablishments:
    def test_list_is_paginated(
        self, api_client: APIClient, make_establishment: Callable[..., Establishment]
    ) -> None:
        make_establishment()

        body = api_client.get("/api/establishments/").json()

        assert body["count"] == 1
        assert {"next", "previous", "results"} <= body.keys()

    def test_detail_by_slug_includes_relations(
        self, api_client: APIClient, make_establishment: Callable[..., Establishment]
    ) -> None:
        establishment = make_establishment(name="Bar da Orla")

        body = api_client.get("/api/establishments/bar-da-orla/").json()

        assert body["name"] == "Bar da Orla"
        assert body["neighborhood"]["slug"] == establishment.neighborhood.slug
        assert [c["slug"] for c in body["categories"]] == ["bares"]

    def test_filters_by_category_and_neighborhood(
        self, api_client: APIClient, make_establishment: Callable[..., Establishment]
    ) -> None:
        pizzeria = Category.objects.create(name="Pizzarias")
        riverside = Neighborhood.objects.create(name="Orla")
        target = make_establishment(categories=[pizzeria], neighborhood=riverside)
        make_establishment(neighborhood=riverside)
        make_establishment(categories=[pizzeria])

        body = api_client.get(
            "/api/establishments/", {"category": "pizzarias", "neighborhood": "orla"}
        ).json()

        assert [item["slug"] for item in body["results"]] == [target.slug]

    def test_search_by_name(
        self, api_client: APIClient, make_establishment: Callable[..., Establishment]
    ) -> None:
        target = make_establishment(name="Sorveteria Tropical")
        make_establishment(name="Bar Central")

        body = api_client.get("/api/establishments/", {"search": "tropical"}).json()

        assert [item["slug"] for item in body["results"]] == [target.slug]

    def test_list_avoids_n_plus_one(
        self,
        api_client: APIClient,
        make_establishment: Callable[..., Establishment],
        django_assert_max_num_queries: DjangoAssertNumQueries,
    ) -> None:
        for _ in range(5):
            make_establishment()

        # count + page + categories prefetch, regardless of how many establishments
        with django_assert_max_num_queries(3):
            api_client.get("/api/establishments/")


class TestPromotions:
    def test_hides_inactive_and_ended_promotions(
        self, api_client: APIClient, make_promotion: Callable[..., Promotion]
    ) -> None:
        today = timezone.localdate()
        visible = make_promotion()
        make_promotion(is_active=False)
        make_promotion(starts_on=today - timedelta(days=10), ends_on=today - timedelta(days=1))

        body = api_client.get("/api/promotions/").json()

        assert [item["id"] for item in body["results"]] == [visible.id]

    def test_hidden_promotion_detail_is_not_found(
        self, api_client: APIClient, make_promotion: Callable[..., Promotion]
    ) -> None:
        inactive = make_promotion(is_active=False)

        response = api_client.get(f"/api/promotions/{inactive.id}/")

        assert response.status_code == status.HTTP_404_NOT_FOUND

    def test_available_today_uses_dates_and_weekday(
        self, api_client: APIClient, make_promotion: Callable[..., Promotion]
    ) -> None:
        today = timezone.localdate()
        usable = make_promotion(weekdays=[today.weekday()])
        make_promotion(weekdays=[(today.weekday() + 1) % 7])
        make_promotion(starts_on=today + timedelta(days=1))

        body = api_client.get("/api/promotions/", {"available_today": "true"}).json()

        assert [item["id"] for item in body["results"]] == [usable.id]

    def test_filters_by_establishment_category_and_neighborhood(
        self,
        api_client: APIClient,
        make_establishment: Callable[..., Establishment],
        make_promotion: Callable[..., Promotion],
    ) -> None:
        pizzeria = Category.objects.create(name="Pizzarias")
        riverside = Neighborhood.objects.create(name="Orla")
        place = make_establishment(categories=[pizzeria], neighborhood=riverside)
        target = make_promotion(establishment=place)
        make_promotion()

        for params in (
            {"establishment": place.slug},
            {"category": "pizzarias"},
            {"neighborhood": "orla"},
        ):
            body = api_client.get("/api/promotions/", params).json()
            assert [item["id"] for item in body["results"]] == [target.id], params

    def test_exposes_prices_as_strings_and_weekdays_as_numbers(
        self, api_client: APIClient, make_promotion: Callable[..., Promotion]
    ) -> None:
        make_promotion(regular_price="30.00", promo_price="19.90", weekdays=[4, 5])

        item = api_client.get("/api/promotions/").json()["results"][0]

        assert (item["regular_price"], item["promo_price"]) == ("30.00", "19.90")
        assert item["weekdays"] == [4, 5]
        assert {"slug", "name", "neighborhood"} == item["establishment"].keys()

    def test_list_avoids_n_plus_one(
        self,
        api_client: APIClient,
        make_promotion: Callable[..., Promotion],
        django_assert_max_num_queries: DjangoAssertNumQueries,
    ) -> None:
        for _ in range(5):
            make_promotion()

        with django_assert_max_num_queries(2):
            api_client.get("/api/promotions/")

    def test_anonymous_cannot_write(
        self, api_client: APIClient, make_establishment: Callable[..., Establishment]
    ) -> None:
        establishment = make_establishment()

        response = api_client.post(
            "/api/promotions/",
            {"title": "Falsa", "establishment": establishment.id},
            format="json",
        )

        assert response.status_code == status.HTTP_401_UNAUTHORIZED
        assert not Promotion.objects.exists()
