from collections.abc import Callable
from datetime import date, timedelta

import pytest
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from catalog.models import Promotion

pytestmark = pytest.mark.django_db

URL = "/api/promotions/"
SATURDAY, SUNDAY, WEDNESDAY = 5, 6, 2


def titles(api_client: APIClient, **params: str) -> set[str]:
    return {item["title"] for item in api_client.get(URL, params).json()["results"]}


def next_weekday(weekday: int) -> date:
    today = timezone.localdate()  # region's time zone, like the API
    return today + timedelta(days=(weekday - today.weekday()) % 7 or 7)


class TestWeekdayFilter:
    def test_returns_promotions_that_run_on_that_weekday(
        self, api_client: APIClient, make_promotion: Callable[..., Promotion]
    ) -> None:
        make_promotion(title="Fim de semana", weekdays=[SATURDAY, SUNDAY])
        make_promotion(title="Quarta", weekdays=[WEDNESDAY])
        make_promotion(title="Todo dia")

        assert titles(api_client, weekday=str(SATURDAY)) == {"Fim de semana", "Todo dia"}

    @pytest.mark.parametrize("value", ["7", "-1", "sabado", "1.5"])
    def test_rejects_invalid_weekday(self, api_client: APIClient, value: str) -> None:
        response = api_client.get(URL, {"weekday": value})

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "weekday" in response.json()


class TestDateFilter:
    def test_uses_the_period_and_the_weekday_of_the_date(
        self, api_client: APIClient, make_promotion: Callable[..., Promotion]
    ) -> None:
        saturday = next_weekday(SATURDAY)
        make_promotion(title="Sábado", weekdays=[SATURDAY])
        make_promotion(title="Quarta", weekdays=[WEDNESDAY])
        make_promotion(title="Começa depois", starts_on=saturday + timedelta(days=1))
        make_promotion(title="Acaba antes", ends_on=saturday - timedelta(days=1))

        assert titles(api_client, on=saturday.isoformat()) == {"Sábado"}

    def test_includes_promotions_that_start_later_but_before_the_date(
        self, api_client: APIClient, make_promotion: Callable[..., Promotion]
    ) -> None:
        saturday = next_weekday(SATURDAY)
        make_promotion(title="Agendada", starts_on=saturday)

        assert titles(api_client, on=saturday.isoformat()) == {"Agendada"}

    @pytest.mark.parametrize("value", ["05/12/2026", "2026-13-01", "amanha"])
    def test_rejects_invalid_date(self, api_client: APIClient, value: str) -> None:
        response = api_client.get(URL, {"on": value})

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "on" in response.json()
