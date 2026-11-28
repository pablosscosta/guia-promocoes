"""Accent- and case-insensitive search that works the same on SQLite and PostgreSQL.

Searchable models keep a `search_text` column with their text already normalized, and the
search term goes through the same normalization. PostgreSQL's `unaccent` would avoid the extra
column, but it does not exist on SQLite, the development database.
"""

import unicodedata
from typing import Any

from django.db.models import QuerySet
from rest_framework.filters import BaseFilterBackend
from rest_framework.request import Request

SEARCH_PARAM = "search"


def normalize(text: str) -> str:
    """No accents, case folded, single spaces: 'Açaí  da ORLA' becomes 'acai da orla'."""
    decomposed = unicodedata.normalize("NFKD", text)
    without_accents = "".join(char for char in decomposed if not unicodedata.combining(char))
    return " ".join(without_accents.casefold().split())


def search_text(*parts: str) -> str:
    return normalize(" ".join(parts))


class NormalizedSearchFilter(BaseFilterBackend):
    """`?search=` matches when every word of the term appears in the model's `search_text`."""

    def filter_queryset(
        self, request: Request, queryset: QuerySet[Any], view: Any
    ) -> QuerySet[Any]:
        for word in normalize(request.query_params.get(SEARCH_PARAM, "")).split():
            queryset = queryset.filter(search_text__contains=word)
        return queryset
