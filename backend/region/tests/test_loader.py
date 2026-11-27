import copy
import json
from collections.abc import Callable
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path
from typing import Any

import pytest
from django.conf import settings

from accounts.models import User
from catalog.models import Category, Establishment, Neighborhood, Promotion
from conftest import TEST_PASSWORD
from region.loader import RegionPackError, load_region_pack

pytestmark = pytest.mark.django_db

TODAY = date(2026, 3, 10)
REGIONS_DIR = Path(settings.BASE_DIR) / "regions"

VALID_PACK: dict[str, Any] = {
    "neighborhoods": ["Centro", "Orla"],
    "categories": ["Bares", "Cafés"],
    "establishments": [
        {
            "owner": {"username": "demo-bar", "email": "bar@demo.example.com"},
            "name": "Bar da Orla",
            "address": "Av. Beira-Rio, s/n",
            "neighborhood": "Orla",
            "categories": ["Bares"],
            "promotions": [
                {
                    "title": "Happy hour",
                    "regular_price": "20.00",
                    "promo_price": "12.00",
                    "weekdays": [3, 4],
                    "starts_offset_days": -7,
                    "ends_offset_days": 30,
                },
                {"title": "Porção do dia"},
            ],
        }
    ],
}

WritePack = Callable[[dict[str, Any]], Path]


@pytest.fixture
def write_pack(tmp_path: Path) -> WritePack:
    def write(data: dict[str, Any]) -> Path:
        (tmp_path / "data.json").write_text(json.dumps(data), encoding="utf-8")
        return tmp_path

    return write


def pack_with(**changes: Any) -> dict[str, Any]:
    """VALID_PACK with the first establishment (or its first promotion) changed."""
    pack = copy.deepcopy(VALID_PACK)
    establishment = pack["establishments"][0]
    for key, value in changes.pop("promotion", {}).items():
        establishment["promotions"][0][key] = value
    establishment.update(changes)
    return pack


def load(path: Path, password: str | None = None) -> Any:
    return load_region_pack(path, today=TODAY, merchant_password=password)


class TestLoad:
    def test_creates_everything_and_reports_counts(self, write_pack: WritePack) -> None:
        summary = load(write_pack(VALID_PACK))

        assert (summary.neighborhoods, summary.categories) == (2, 2)
        assert (summary.establishments, summary.promotions) == (1, 2)
        establishment = Establishment.objects.get(owner__username="demo-bar")
        assert establishment.neighborhood.name == "Orla"
        assert [c.name for c in establishment.categories.all()] == ["Bares"]

    def test_dates_are_relative_to_the_load_day(self, write_pack: WritePack) -> None:
        load(write_pack(VALID_PACK))

        happy_hour = Promotion.objects.get(title="Happy hour")
        assert happy_hour.starts_on == TODAY - timedelta(days=7)
        assert happy_hour.ends_on == TODAY + timedelta(days=30)
        assert happy_hour.weekdays == [3, 4]
        assert happy_hour.promo_price == Decimal("12.00")

    def test_defaults_to_every_day_starting_today_without_end(self, write_pack: WritePack) -> None:
        load(write_pack(VALID_PACK))

        promotion = Promotion.objects.get(title="Porção do dia")
        assert (promotion.starts_on, promotion.ends_on) == (TODAY, None)
        assert promotion.weekdays == list(range(7))

    def test_loading_again_updates_without_duplicating(self, write_pack: WritePack) -> None:
        load(write_pack(VALID_PACK))

        load(write_pack(pack_with(name="Bar da Orla Renovado")))

        assert Establishment.objects.count() == 1
        assert Establishment.objects.get().name == "Bar da Orla Renovado"
        assert Promotion.objects.count() == 2
        assert (Neighborhood.objects.count(), Category.objects.count()) == (2, 2)

    def test_does_not_touch_establishments_outside_the_pack(
        self, write_pack: WritePack, make_promotion: Callable[..., Promotion]
    ) -> None:
        real_promotion = make_promotion()

        load(write_pack(VALID_PACK))

        assert Promotion.objects.filter(id=real_promotion.id).exists()

    def test_accepts_the_json_file_path(self, write_pack: WritePack) -> None:
        summary = load(write_pack(VALID_PACK) / "data.json")

        assert summary.establishments == 1


class TestMerchantAccounts:
    def test_have_no_usable_password_by_default(self, write_pack: WritePack) -> None:
        load(write_pack(VALID_PACK))

        assert not User.objects.get(username="demo-bar").has_usable_password()

    def test_get_the_demo_password_when_given(self, write_pack: WritePack) -> None:
        load(write_pack(VALID_PACK), password=TEST_PASSWORD)

        assert User.objects.get(username="demo-bar").check_password(TEST_PASSWORD)

    def test_weak_demo_password_is_rejected(self, write_pack: WritePack) -> None:
        with pytest.raises(RegionPackError, match="DEMO_MERCHANT_PASSWORD"):
            load(write_pack(VALID_PACK), password="123")

        assert not User.objects.exists()


class TestInvalidPacks:
    @pytest.mark.parametrize(
        ("pack", "message"),
        [
            (pack_with(neighborhood="Inexistente"), r"establishments\[0\]\.neighborhood"),
            (pack_with(categories=["Bares", "Pizzarias"]), r"establishments\[0\]\.categories\[1\]"),
            (pack_with(categories=[]), "ao menos uma categoria"),
            (pack_with(promotion={"weekdays": [7]}), r"promotions\[0\]\.weekdays"),
            (pack_with(promotion={"weekdays": [True]}), r"promotions\[0\]\.weekdays"),
            (pack_with(promotion={"promo_price": 12}), "escreva números como texto"),
            (pack_with(promotion={"promo_price": "25.00"}), "menor que o normal"),
            (pack_with(promotion={"ends_offset_days": -30}), "anterior à de início"),
            (pack_with(promotion={"is_active": "sim"}), r"promotions\[0\]\.is_active"),
            (pack_with(promotion={"titel": "x"}), "chaves desconhecidas \\['titel'\\]"),
            (pack_with(owner={"username": "x"}), "chaves obrigatórias ausentes \\['email'\\]"),
            (
                {"neighborhoods": [], "categories": []},
                "chaves obrigatórias ausentes \\['establishments'\\]",
            ),
            ({**VALID_PACK, "categories": ["Bares", "Bares"]}, "nome repetido 'Bares'"),
        ],
    )
    def test_report_where_the_error_is(
        self, write_pack: WritePack, pack: dict[str, Any], message: str
    ) -> None:
        with pytest.raises(RegionPackError, match=message):
            load(write_pack(pack))

    def test_nothing_is_saved_when_any_item_fails(self, write_pack: WritePack) -> None:
        pack = copy.deepcopy(VALID_PACK)
        broken = copy.deepcopy(pack["establishments"][0])
        broken["owner"] = {"username": "demo-cafe", "email": "cafe@demo.example.com"}
        broken["neighborhood"] = "Inexistente"
        pack["establishments"].append(broken)

        with pytest.raises(RegionPackError):
            load(write_pack(pack))

        assert not Establishment.objects.exists()
        assert not Neighborhood.objects.exists()
        assert not User.objects.exists()

    def test_owner_email_must_be_unique(
        self, write_pack: WritePack, make_user: Callable[..., User]
    ) -> None:
        make_user(email="bar@demo.example.com")

        with pytest.raises(RegionPackError, match=r"establishments\[0\]\.owner"):
            load(write_pack(VALID_PACK))

    def test_invalid_json(self, tmp_path: Path) -> None:
        (tmp_path / "data.json").write_text("{ not json", encoding="utf-8")

        with pytest.raises(RegionPackError, match="não é um JSON válido"):
            load(tmp_path)

    def test_missing_file(self, tmp_path: Path) -> None:
        with pytest.raises(RegionPackError, match="Arquivo não encontrado"):
            load(tmp_path)


@pytest.mark.parametrize(
    "pack_dir", sorted(p for p in REGIONS_DIR.iterdir() if p.is_dir()), ids=lambda p: p.name
)
def test_shipped_packs_are_valid(pack_dir: Path) -> None:
    summary = load(pack_dir)

    assert summary.establishments > 0
