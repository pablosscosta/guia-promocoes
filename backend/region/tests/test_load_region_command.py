from io import StringIO
from pathlib import Path

import pytest
from django.conf import settings
from django.core.management import CommandError, call_command

from accounts.models import User
from catalog.models import Establishment
from conftest import TEST_PASSWORD

pytestmark = pytest.mark.django_db

EXAMPLE_PACK = Path(settings.BASE_DIR) / "regions" / "example"


def test_loads_pack_and_prints_summary() -> None:
    output = StringIO()

    call_command("load_region", str(EXAMPLE_PACK), stdout=output)

    assert "3 estabelecimentos" in output.getvalue()
    assert "DEMO_MERCHANT_PASSWORD" in output.getvalue()
    assert Establishment.objects.count() == 3


def test_uses_demo_password_from_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DEMO_MERCHANT_PASSWORD", TEST_PASSWORD)

    call_command("load_region", str(EXAMPLE_PACK), stdout=StringIO())

    assert User.objects.get(username="exemplo-bar").check_password(TEST_PASSWORD)


def test_invalid_pack_becomes_command_error(tmp_path: Path) -> None:
    with pytest.raises(CommandError, match="Arquivo não encontrado"):
        call_command("load_region", str(tmp_path), stdout=StringIO())
