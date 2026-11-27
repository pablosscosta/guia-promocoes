from dataclasses import asdict

from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from region.conf import get_region_settings


class RegionSettingsView(APIView):
    """Public settings the frontend needs to present this deployment's region."""

    authentication_classes: list = []
    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        return Response(asdict(get_region_settings()))
