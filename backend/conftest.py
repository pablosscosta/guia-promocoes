import itertools
from collections.abc import Callable, Iterator
from typing import Any

import pytest
from django.core.cache import cache
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import User
from catalog.models import Category, Establishment, Neighborhood, Promotion

TEST_PASSWORD = "Senha-forte-para-testes-123"

_sequence = itertools.count(1)


@pytest.fixture(autouse=True)
def _isolated_cache() -> Iterator[None]:
    """Throttling counters live in the cache; tests must not share them."""
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def api_client() -> APIClient:
    return APIClient()


@pytest.fixture
def authenticate(api_client: APIClient) -> Callable[[User], APIClient]:
    """Authenticates the client with a real JWT, exercising the same path as the frontend."""

    def login(user: User) -> APIClient:
        access = RefreshToken.for_user(user).access_token
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        return api_client

    return login


@pytest.fixture
def category(db: None) -> Category:
    return Category.objects.create(name="Bares")


@pytest.fixture
def neighborhood(db: None) -> Neighborhood:
    return Neighborhood.objects.create(name="Centro")


@pytest.fixture
def make_user(db: None) -> Callable[..., User]:
    def factory(**overrides: Any) -> User:
        number = next(_sequence)
        data = {"username": f"user{number}", "email": f"user{number}@example.com"} | overrides
        password = data.pop("password", TEST_PASSWORD)
        return User.objects.create_user(password=password, **data)

    return factory


@pytest.fixture
def make_establishment(
    make_user: Callable[..., User], category: Category, neighborhood: Neighborhood
) -> Callable[..., Establishment]:
    def factory(**overrides: Any) -> Establishment:
        number = next(_sequence)
        categories = overrides.pop("categories", [category])
        data = {
            "owner": overrides.pop("owner", None) or make_user(),
            "name": f"Estabelecimento {number}",
            "address": f"Rua {number}, 100",
            "neighborhood": neighborhood,
        } | overrides
        establishment = Establishment.objects.create(**data)
        establishment.categories.set(categories)
        return establishment

    return factory


@pytest.fixture
def make_promotion(make_establishment: Callable[..., Establishment]) -> Callable[..., Promotion]:
    def factory(**overrides: Any) -> Promotion:
        number = next(_sequence)
        weekdays = overrides.pop("weekdays", None)
        establishment = overrides.pop("establishment", None) or make_establishment()
        data = {"title": f"Promoção {number}"} | overrides
        promotion = Promotion(establishment=establishment, **data)
        if weekdays is not None:
            promotion.set_weekdays(weekdays)
        promotion.save()
        return promotion

    return factory


@pytest.fixture
def merchant(make_establishment: Callable[..., Establishment]) -> User:
    return make_establishment().owner
