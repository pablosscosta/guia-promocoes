from collections.abc import Callable
from typing import Any

import pytest
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User
from catalog.models import Category, Establishment, Neighborhood
from conftest import TEST_PASSWORD

pytestmark = pytest.mark.django_db

REGISTER_URL = "/api/auth/register/"
TOKEN_URL = "/api/auth/token/"
REFRESH_URL = "/api/auth/token/refresh/"
LOGOUT_URL = "/api/auth/logout/"
ME_URL = "/api/auth/me/"


@pytest.fixture
def registration(category: Category, neighborhood: Neighborhood) -> dict[str, Any]:
    return {
        "username": "bardaorla",
        "email": "Contato@BarDaOrla.example",
        "password": TEST_PASSWORD,
        "establishment": {
            "name": "Bar da Orla",
            "address": "Av. Beira-Rio, 10",
            "neighborhood": neighborhood.id,
            "categories": [category.id],
        },
    }


class TestRegister:
    def test_creates_user_and_establishment_and_logs_in(
        self, api_client: APIClient, registration: dict[str, Any], category: Category
    ) -> None:
        response = api_client.post(REGISTER_URL, registration, format="json")

        assert response.status_code == status.HTTP_201_CREATED
        body = response.json()
        assert {"access", "refresh"} <= body.keys()
        assert body["user"]["establishment"]["slug"] == "bar-da-orla"
        user = User.objects.get(username="bardaorla")
        assert user.email == "contato@bardaorla.example"
        assert list(user.establishment.categories.all()) == [category]

    def test_rejects_weak_password(
        self, api_client: APIClient, registration: dict[str, Any]
    ) -> None:
        response = api_client.post(REGISTER_URL, registration | {"password": "123"}, format="json")

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "password" in response.json()
        assert not User.objects.exists()

    @pytest.mark.parametrize(
        "establishment",
        [
            {},
            {"name": "Sem endereço", "neighborhood": None, "categories": []},
            {"name": "X", "address": "Y", "neighborhood": 999, "categories": [999]},
        ],
    )
    def test_invalid_establishment_creates_nothing(
        self,
        api_client: APIClient,
        registration: dict[str, Any],
        establishment: dict[str, Any],
    ) -> None:
        response = api_client.post(
            REGISTER_URL, registration | {"establishment": establishment}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "establishment" in response.json()
        assert not User.objects.exists()
        assert not Establishment.objects.exists()

    def test_email_is_unique_ignoring_case(
        self,
        api_client: APIClient,
        registration: dict[str, Any],
        make_user: Callable[..., User],
    ) -> None:
        make_user(email="contato@bardaorla.example")

        response = api_client.post(REGISTER_URL, registration, format="json")

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "email" in response.json()

    def test_username_is_unique_ignoring_case(
        self,
        api_client: APIClient,
        registration: dict[str, Any],
        make_user: Callable[..., User],
    ) -> None:
        make_user(username="BarDaOrla")

        response = api_client.post(REGISTER_URL, registration, format="json")

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "username" in response.json()


class TestTokens:
    def test_login_returns_token_pair(self, api_client: APIClient, merchant: User) -> None:
        response = api_client.post(
            TOKEN_URL, {"username": merchant.username, "password": TEST_PASSWORD}, format="json"
        )

        assert response.status_code == status.HTTP_200_OK
        assert {"access", "refresh"} <= response.json().keys()

    def test_wrong_password_is_rejected(self, api_client: APIClient, merchant: User) -> None:
        response = api_client.post(
            TOKEN_URL, {"username": merchant.username, "password": "errada"}, format="json"
        )

        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_refresh_rotates_and_invalidates_previous_token(
        self, api_client: APIClient, merchant: User
    ) -> None:
        tokens = api_client.post(
            TOKEN_URL, {"username": merchant.username, "password": TEST_PASSWORD}, format="json"
        ).json()

        first = api_client.post(REFRESH_URL, {"refresh": tokens["refresh"]}, format="json")
        reused = api_client.post(REFRESH_URL, {"refresh": tokens["refresh"]}, format="json")

        assert first.status_code == status.HTTP_200_OK
        assert first.json()["refresh"] != tokens["refresh"]
        assert reused.status_code == status.HTTP_401_UNAUTHORIZED

    def test_logout_revokes_refresh_token(self, api_client: APIClient, merchant: User) -> None:
        tokens = api_client.post(
            TOKEN_URL, {"username": merchant.username, "password": TEST_PASSWORD}, format="json"
        ).json()

        logout = api_client.post(LOGOUT_URL, {"refresh": tokens["refresh"]}, format="json")
        refresh = api_client.post(REFRESH_URL, {"refresh": tokens["refresh"]}, format="json")

        assert logout.status_code == status.HTTP_200_OK
        assert refresh.status_code == status.HTTP_401_UNAUTHORIZED

    def test_login_is_rate_limited(self, api_client: APIClient, merchant: User) -> None:
        credentials = {"username": merchant.username, "password": "errada"}
        for _ in range(10):
            api_client.post(TOKEN_URL, credentials, format="json")

        response = api_client.post(TOKEN_URL, credentials, format="json")

        assert response.status_code == status.HTTP_429_TOO_MANY_REQUESTS


class TestMe:
    def test_returns_user_and_establishment(
        self, authenticate: Callable[[User], APIClient], merchant: User
    ) -> None:
        body = authenticate(merchant).get(ME_URL).json()

        assert body["username"] == merchant.username
        assert body["establishment"]["slug"] == merchant.establishment.slug

    def test_requires_authentication(self, api_client: APIClient) -> None:
        assert api_client.get(ME_URL).status_code == status.HTTP_401_UNAUTHORIZED
