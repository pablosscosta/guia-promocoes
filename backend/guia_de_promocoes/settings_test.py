"""Settings used by the test suite: production defaults plus test-only overrides."""

import os

os.environ.setdefault(
    "DJANGO_SECRET_KEY", "insecure-key-for-tests-only-padded-to-pass-hmac-length-checks"
)

from guia_de_promocoes.settings import *  # noqa: F403

SECURE_SSL_REDIRECT = False
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
# No collectstatic or cache table in tests.
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}
CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
WHITENOISE_AUTOREFRESH = True
