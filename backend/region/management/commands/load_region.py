import os
from pathlib import Path
from typing import Any

from django.core.management.base import BaseCommand, CommandError, CommandParser
from django.utils import timezone

from region.loader import RegionPackError, load_region_pack

PASSWORD_VARIABLE = "DEMO_MERCHANT_PASSWORD"


class Command(BaseCommand):
    help = (
        "Carrega um pacote de região (bairros, categorias, estabelecimentos e promoções). "
        "Pode ser executado de novo: atualiza os dados e recria as promoções do pacote. "
        f"Defina {PASSWORD_VARIABLE} para que as contas do pacote possam entrar no painel."
    )

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("path", type=Path, help="Pasta do pacote ou caminho do data.json.")

    def handle(self, *args: Any, path: Path, **options: Any) -> None:
        password = os.environ.get(PASSWORD_VARIABLE) or None
        try:
            summary = load_region_pack(path, today=timezone.localdate(), merchant_password=password)
        except RegionPackError as error:
            raise CommandError(str(error)) from error

        self.stdout.write(
            self.style.SUCCESS(
                f"Pacote carregado: {summary.neighborhoods} bairros, "
                f"{summary.categories} categorias, {summary.establishments} estabelecimentos "
                f"e {summary.promotions} promoções."
            )
        )
        if password is None:
            self.stdout.write(
                "Contas novas do pacote ficaram sem senha. "
                f"Defina {PASSWORD_VARIABLE} para usá-las."
            )
