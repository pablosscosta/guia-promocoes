from collections.abc import Iterable
from datetime import date, timedelta

WEEK = 7


def has_valid_day(starts_on: date, ends_on: date | None, weekdays: Iterable[int]) -> bool:
    """Whether the period contains at least one of the weekdays (0 = Monday ... 6 = Sunday).

    A promotion from Wednesday to Thursday marked only for Saturday would never be usable.
    """
    days = set(weekdays)
    if not days:
        return False
    # Inverted dates are reported by their own rule; one error at a time is clearer.
    if ends_on is None or ends_on < starts_on or (ends_on - starts_on).days >= WEEK - 1:
        return True
    span = (ends_on - starts_on).days + 1
    return any((starts_on + timedelta(days=offset)).weekday() in days for offset in range(span))
