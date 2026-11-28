from collections.abc import Callable

import pytest
from rest_framework.test import APIClient

from catalog.models import Establishment

pytestmark = pytest.mark.django_db

PAGE_SIZE = 20


@pytest.fixture
def two_pages(make_establishment: Callable[..., Establishment]) -> None:
    for _ in range(PAGE_SIZE + 1):
        make_establishment()


@pytest.mark.usefixtures("two_pages")
class TestPagePagination:
    def test_reports_current_page_and_total(self, api_client: APIClient) -> None:
        body = api_client.get("/api/establishments/", {"page": 2}).json()

        assert (body["count"], body["page"], body["total_pages"]) == (PAGE_SIZE + 1, 2, 2)
        assert len(body["results"]) == 1

    @pytest.mark.parametrize(("requested", "served"), [("99", 2), ("0", 1), ("abc", 1)])
    def test_out_of_range_page_serves_nearest_page(
        self, api_client: APIClient, requested: str, served: int
    ) -> None:
        response = api_client.get("/api/establishments/", {"page": requested})

        assert response.status_code == 200
        assert response.json()["page"] == served


def test_empty_list_is_page_one_of_one(api_client: APIClient) -> None:
    body = api_client.get("/api/promotions/").json()

    assert (body["count"], body["page"], body["total_pages"]) == (0, 1, 1)
