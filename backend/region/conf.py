from dataclasses import dataclass

from django.conf import settings


@dataclass(frozen=True)
class RegionSettings:
    """What makes one deployment specific to its city or region."""

    site_name: str
    region_name: str
    locale: str
    currency: str
    time_zone: str


def get_region_settings() -> RegionSettings:
    return RegionSettings(
        site_name=settings.SITE_NAME,
        region_name=settings.REGION_NAME,
        locale=settings.REGION_LOCALE,
        currency=settings.REGION_CURRENCY,
        time_zone=settings.TIME_ZONE,
    )
