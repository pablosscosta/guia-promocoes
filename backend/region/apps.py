from django.apps import AppConfig


class RegionAppConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "region"
    verbose_name = "região"

    def ready(self) -> None:
        from region import checks  # noqa: F401  registers the system checks
