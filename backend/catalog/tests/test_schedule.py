from collections.abc import Callable
from datetime import date

import pytest
from django.core.exceptions import ValidationError
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User
from catalog.models import Promotion
from catalog.schedule import has_valid_day

WEDNESDAY = date(2026, 12, 2)
THURSDAY = date(2026, 12, 3)
SATURDAY, SUNDAY = 5, 6


@pytest.mark.parametrize(
    ("starts_on", "ends_on", "weekdays", "expected"),
    [
        (WEDNESDAY, THURSDAY, [SATURDAY], False),
        (WEDNESDAY, THURSDAY, [SATURDAY, 3], True),
        (WEDNESDAY, None, [SATURDAY], True),
        (WEDNESDAY, date(2026, 12, 8), [SUNDAY], True),
        (WEDNESDAY, WEDNESDAY, [2], True),
        (WEDNESDAY, WEDNESDAY, [], False),
    ],
)
def test_has_valid_day(
    starts_on: date, ends_on: date | None, weekdays: list[int], expected: bool
) -> None:
    assert has_valid_day(starts_on, ends_on, weekdays) is expected


@pytest.mark.django_db
def test_model_validation_rejects_period_without_selected_day(
    make_promotion: Callable[..., Promotion],
) -> None:
    promotion = make_promotion(starts_on=WEDNESDAY, ends_on=None, weekdays=[SATURDAY])
    promotion.ends_on = THURSDAY

    with pytest.raises(ValidationError, match="não inclui nenhum dos dias"):
        promotion.full_clean()


@pytest.mark.django_db
class TestMerchantApi:
    URL = "/api/merchant/promotions/"

    def test_rejects_period_without_selected_day(
        self, authenticate: Callable[[User], APIClient], merchant: User
    ) -> None:
        response = authenticate(merchant).post(
            self.URL,
            {
                "title": "Só no sábado",
                "starts_on": WEDNESDAY.isoformat(),
                "ends_on": THURSDAY.isoformat(),
                "weekdays": [SATURDAY],
            },
            format="json",
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "weekdays" in response.json()

    def test_partial_update_checks_the_stored_period(
        self,
        authenticate: Callable[[User], APIClient],
        merchant: User,
        make_promotion: Callable[..., Promotion],
    ) -> None:
        own = make_promotion(
            establishment=merchant.establishment, starts_on=WEDNESDAY, ends_on=THURSDAY
        )

        response = authenticate(merchant).patch(
            f"{self.URL}{own.id}/", {"weekdays": [SATURDAY]}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "weekdays" in response.json()
