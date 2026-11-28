from typing import Any

from django.core.paginator import EmptyPage, PageNotAnInteger, Paginator
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response


class ClampedPaginator(Paginator):
    """Out-of-range pages become the nearest valid page instead of an error.

    Deleting the last item of the last page, or an old link with ?page=99, should show the
    last page, not a 404. Same behavior as Django's Paginator.get_page().
    """

    def validate_number(self, number: Any) -> int:
        try:
            return super().validate_number(number)
        except PageNotAnInteger:
            return 1
        except EmptyPage:
            return 1 if int(number) < 1 else self.num_pages


class PagePagination(PageNumberPagination):
    """Page-number pagination that also tells clients the current page and the total."""

    django_paginator_class = ClampedPaginator

    def get_paginated_response(self, data: Any) -> Response:
        return Response(
            {
                "count": self.page.paginator.count,
                "page": self.page.number,
                "total_pages": self.page.paginator.num_pages,
                "next": self.get_next_link(),
                "previous": self.get_previous_link(),
                "results": data,
            }
        )
