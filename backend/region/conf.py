from dataclasses import dataclass

from django.conf import settings


@dataclass(frozen=True)
class MapPoint:
    latitude: float
    longitude: float


@dataclass(frozen=True)
class DemoLogin:
    username: str
    password: str


@dataclass(frozen=True)
class RegionSettings:
    """What makes one deployment specific to its city or region."""

    site_name: str
    region_name: str
    locale: str
    currency: str
    time_zone: str
    demo_notice: str
    map_center: MapPoint | None
    demo_login: DemoLogin | None


def get_region_settings() -> RegionSettings:
    return RegionSettings(
        site_name=settings.SITE_NAME,
        region_name=settings.REGION_NAME,
        locale=settings.REGION_LOCALE,
        currency=settings.REGION_CURRENCY,
        time_zone=settings.TIME_ZONE,
        demo_notice=settings.REGION_DEMO_NOTICE,
        map_center=None
        if settings.REGION_MAP_CENTER is None
        else MapPoint(*settings.REGION_MAP_CENTER),
        demo_login=_demo_login(),
    )


def _demo_login() -> DemoLogin | None:
    """Only when both are set: a password is never shown unless a demo login was chosen."""
    if settings.DEMO_LOGIN_USERNAME and settings.DEMO_MERCHANT_PASSWORD:
        return DemoLogin(settings.DEMO_LOGIN_USERNAME, settings.DEMO_MERCHANT_PASSWORD)
    return None
