from collections.abc import Callable
from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.db import IntegrityError, transaction

from catalog.models import Category, Establishment, Promotion

DAY = date(2026, 3, 10)


@pytest.mark.django_db
class TestSlugs:
    def test_generated_from_name_without_accents(self) -> None:
        category = Category.objects.create(name="Açaí & Sorvetes")

        assert category.slug == "acai-sorvetes"

    def test_suffix_keeps_slugs_unique(
        self, make_establishment: Callable[..., Establishment]
    ) -> None:
        first = make_establishment(name="Bar do Porto")
        second = make_establishment(name="Bar do Porto")

        assert (first.slug, second.slug) == ("bar-do-porto", "bar-do-porto-2")

    def test_explicit_slug_is_kept(self) -> None:
        category = Category.objects.create(name="Pizzarias", slug="pizza")

        assert category.slug == "pizza"


@pytest.mark.django_db
class TestPromotionPublished:
    def test_excludes_inactive(self, make_promotion: Callable[..., Promotion]) -> None:
        make_promotion(is_active=False, starts_on=DAY)

        assert not Promotion.objects.published(DAY).exists()

    def test_excludes_promotions_that_already_ended(
        self, make_promotion: Callable[..., Promotion]
    ) -> None:
        make_promotion(starts_on=DAY - timedelta(days=5), ends_on=DAY - timedelta(days=1))

        assert not Promotion.objects.published(DAY).exists()

    def test_includes_last_day_open_ended_and_upcoming(
        self, make_promotion: Callable[..., Promotion]
    ) -> None:
        last_day = make_promotion(starts_on=DAY - timedelta(days=3), ends_on=DAY)
        open_ended = make_promotion(starts_on=DAY - timedelta(days=30), ends_on=None)
        upcoming = make_promotion(starts_on=DAY + timedelta(days=2))

        assert set(Promotion.objects.published(DAY)) == {last_day, open_ended, upcoming}


@pytest.mark.django_db
class TestPromotionAvailableOn:
    def test_requires_promotion_to_have_started(
        self, make_promotion: Callable[..., Promotion]
    ) -> None:
        make_promotion(starts_on=DAY + timedelta(days=1))

        assert not Promotion.objects.available_on(DAY).exists()

    def test_matches_only_selected_weekdays(self, make_promotion: Callable[..., Promotion]) -> None:
        same_weekday = make_promotion(starts_on=DAY, weekdays=[DAY.weekday()])
        make_promotion(starts_on=DAY, weekdays=[(DAY.weekday() + 1) % 7])

        assert list(Promotion.objects.available_on(DAY)) == [same_weekday]


@pytest.mark.django_db
class TestPromotionWeekdays:
    def test_defaults_to_every_day(self, make_promotion: Callable[..., Promotion]) -> None:
        assert make_promotion().weekdays == [0, 1, 2, 3, 4, 5, 6]

    def test_set_weekdays_round_trips(self, make_promotion: Callable[..., Promotion]) -> None:
        promotion = make_promotion(weekdays=[4, 5])

        promotion.refresh_from_db()

        assert promotion.weekdays == [4, 5]


@pytest.mark.django_db
class TestDatabaseConstraints:
    """The database rejects invalid data even if it bypasses the API (admin, scripts, seeds)."""

    def test_promo_price_must_be_below_regular_price(
        self, make_promotion: Callable[..., Promotion]
    ) -> None:
        with pytest.raises(IntegrityError), transaction.atomic():
            make_promotion(regular_price=Decimal("20.00"), promo_price=Decimal("20.00"))

    def test_end_date_cannot_precede_start(self, make_promotion: Callable[..., Promotion]) -> None:
        with pytest.raises(IntegrityError), transaction.atomic():
            make_promotion(starts_on=DAY, ends_on=DAY - timedelta(days=1))

    def test_at_least_one_weekday(self, make_promotion: Callable[..., Promotion]) -> None:
        with pytest.raises(IntegrityError), transaction.atomic():
            make_promotion(weekdays=[])

    def test_coordinates_come_in_pairs(
        self, make_establishment: Callable[..., Establishment]
    ) -> None:
        with pytest.raises(IntegrityError), transaction.atomic():
            make_establishment(latitude=Decimal("-2.443"), longitude=None)
