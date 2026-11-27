from typing import Any

from rest_framework.permissions import BasePermission
from rest_framework.request import Request


class IsMerchant(BasePermission):
    """Authenticated user who manages an establishment."""

    message = "Apenas contas de estabelecimento podem acessar esta área."

    def has_permission(self, request: Request, view: Any) -> bool:
        user = request.user
        return bool(user and user.is_authenticated and hasattr(user, "establishment"))
