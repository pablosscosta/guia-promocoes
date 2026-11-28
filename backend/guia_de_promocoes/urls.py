from django.contrib import admin
from django.urls import include, path

from region.views import RegionSettingsView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/config/", RegionSettingsView.as_view(), name="region-settings"),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("catalog.urls")),
]
