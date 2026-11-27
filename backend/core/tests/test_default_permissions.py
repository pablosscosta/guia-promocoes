import pytest
from rest_framework import status
from rest_framework.test import APIClient

from core.models import Category


@pytest.fixture
def api_client() -> APIClient:
    return APIClient()


@pytest.mark.django_db
class TestAnonymousAccess:
    def test_can_read_categories(self, api_client: APIClient) -> None:
        Category.objects.create(name="Bar")

        response = api_client.get("/api/categories/")

        assert response.status_code == status.HTTP_200_OK

    def test_cannot_create_category(self, api_client: APIClient) -> None:
        response = api_client.post("/api/categories/", {"name": "Spam"}, format="json")

        assert response.status_code == status.HTTP_401_UNAUTHORIZED
        assert not Category.objects.exists()

    def test_cannot_delete_category(self, api_client: APIClient) -> None:
        category = Category.objects.create(name="Bar")

        response = api_client.delete(f"/api/categories/{category.id}/")

        assert response.status_code == status.HTTP_401_UNAUTHORIZED
        assert Category.objects.filter(id=category.id).exists()
