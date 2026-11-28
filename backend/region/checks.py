import re
from typing import Any

from django.core.checks import CheckMessage, Error, register

from region.conf import get_region_settings

LOCALE_PATTERN = re.compile(r"^[a-z]{2,3}(-[A-Z]{2})?$")
CURRENCY_PATTERN = re.compile(r"^[A-Z]{3}$")


@register()
def check_region_settings(app_configs: Any = None, **kwargs: Any) -> list[CheckMessage]:
    region = get_region_settings()
    errors: list[CheckMessage] = []
    if not region.site_name.strip():
        errors.append(Error("SITE_NAME must not be empty.", id="region.E001"))
    if not region.region_name.strip():
        errors.append(Error("REGION_NAME must not be empty.", id="region.E002"))
    if not LOCALE_PATTERN.match(region.locale):
        errors.append(
            Error(
                f"REGION_LOCALE must be a BCP 47 tag such as 'pt-BR', got {region.locale!r}.",
                id="region.E003",
            )
        )
    if not CURRENCY_PATTERN.match(region.currency):
        errors.append(
            Error(
                f"REGION_CURRENCY must be an ISO 4217 code such as 'BRL', got {region.currency!r}.",
                id="region.E004",
            )
        )
    return errors
