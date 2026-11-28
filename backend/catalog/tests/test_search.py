from collections.abc import Callable

import pytest
from rest_framework.test import APIClient

from catalog.models import Establishment, Promotion
from catalog.search import normalize


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("Açaí  da ORLA", "acai da orla"),
        ("Tucunaré", "tucunare"),
        ("  Maré\tMansa ", "mare mansa"),
        ("Straße", "strasse"),
    ],
)
def test_normalize(text: str, expected: str) -> None:
    assert normalize(text) == expected


def titles(api_client: APIClient, url: str, search: str) -> list[str]:
    results = api_client.get(url, {"search": search}).json()["results"]
    return [item.get("title") or item["name"] for item in results]


@pytest.mark.django_db
class TestPromotionSearch:
    @pytest.mark.parametrize("term", ["tucunare", "TUCUNARÉ", "tucunaré", "brasa tucunare"])
    def test_ignores_accents_case_and_word_order(
        self, api_client: APIClient, make_promotion: Callable[..., Promotion], term: str
    ) -> None:
        make_promotion(title="Tucunaré na brasa")
        make_promotion(title="Pizza grande")

        assert titles(api_client, "/api/promotions/", term) == ["Tucunaré na brasa"]

    def test_finds_by_establishment_name(
        self,
        api_client: APIClient,
        make_establishment: Callable[..., Establishment],
        make_promotion: Callable[..., Promotion],
    ) -> None:
        bar = make_establishment(name="Maré Mansa Bar")
        make_promotion(establishment=bar, title="Happy hour")
        make_promotion(title="Outra")

        assert titles(api_client, "/api/promotions/", "mare mansa") == ["Happy hour"]

    def test_follows_establishment_rename(
        self,
        api_client: APIClient,
        make_establishment: Callable[..., Establishment],
        make_promotion: Callable[..., Promotion],
    ) -> None:
        bar = make_establishment(name="Bar Antigo")
        make_promotion(establishment=bar, title="Happy hour")

        bar.name = "Açaí Novo"
        bar.save()

        assert titles(api_client, "/api/promotions/", "acai novo") == ["Happy hour"]
        assert titles(api_client, "/api/promotions/", "antigo") == []

    def test_partial_save_still_updates_search_text(
        self, api_client: APIClient, make_promotion: Callable[..., Promotion]
    ) -> None:
        promotion = make_promotion(title="Antes")

        promotion.title = "Caldeirada"
        promotion.save(update_fields=["title"])

        assert titles(api_client, "/api/promotions/", "caldeirada") == ["Caldeirada"]


@pytest.mark.django_db
def test_establishment_search_ignores_accents(
    api_client: APIClient, make_establishment: Callable[..., Establishment]
) -> None:
    make_establishment(name="Cantinho do Açaí", description="Açaí batido na hora")
    make_establishment(name="Pizzaria")

    assert titles(api_client, "/api/establishments/", "acai") == ["Cantinho do Açaí"]
