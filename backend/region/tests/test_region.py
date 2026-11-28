import pytest
from pytest_django import Settings
from rest_framework import status
from rest_framework.test import APIClient

from region.checks import check_region_settings


class TestRegionSettingsEndpoint:
    def test_exposes_configured_region(self, api_client: APIClient, settings: Settings) -> None:
        settings.SITE_NAME = "Promoções de Santarém"
        settings.REGION_NAME = "Santarém"
        settings.REGION_LOCALE = "pt-BR"
        settings.REGION_CURRENCY = "BRL"
        settings.TIME_ZONE = "America/Santarem"
        settings.REGION_DEMO_NOTICE = "Dados fictícios."

        response = api_client.get("/api/config/")

        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {
            "site_name": "Promoções de Santarém",
            "region_name": "Santarém",
            "locale": "pt-BR",
            "currency": "BRL",
            "time_zone": "America/Santarem",
            "demo_notice": "Dados fictícios.",
        }

    def test_demo_notice_is_empty_by_default(self, api_client: APIClient) -> None:
        assert api_client.get("/api/config/").json()["demo_notice"] == ""

    def test_ignores_invalid_credentials(self, api_client: APIClient) -> None:
        api_client.credentials(HTTP_AUTHORIZATION="Bearer expired-or-invalid")

        assert api_client.get("/api/config/").status_code == status.HTTP_200_OK


class TestRegionChecks:
    def test_default_settings_are_valid(self) -> None:
        assert check_region_settings() == []

    @pytest.mark.parametrize(
        ("setting", "value", "error_id"),
        [
            ("SITE_NAME", " ", "region.E001"),
            ("REGION_NAME", "", "region.E002"),
            ("REGION_LOCALE", "portuguese", "region.E003"),
            ("REGION_CURRENCY", "R$", "region.E004"),
        ],
    )
    def test_reports_invalid_values(
        self, settings: Settings, setting: str, value: str, error_id: str
    ) -> None:
        setattr(settings, setting, value)

        assert [error.id for error in check_region_settings()] == [error_id]
