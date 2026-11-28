from django.db import models
from django.utils.text import slugify

SUFFIX_RESERVE = 6


def unique_slug(model: type[models.Model], value: str, max_length: int) -> str:
    """Slugify value, appending -2, -3... when the slug is already taken in model."""
    base = slugify(value)[: max_length - SUFFIX_RESERVE].strip("-") or "item"
    slug, counter = base, 2
    while model._default_manager.filter(slug=slug).exists():
        slug = f"{base}-{counter}"
        counter += 1
    return slug


class AutoSlugModel(models.Model):
    """Fills an empty `slug` field from `name` on save."""

    class Meta:
        abstract = True

    def save(self, *args, **kwargs) -> None:
        if not self.slug:
            max_length = self._meta.get_field("slug").max_length
            self.slug = unique_slug(type(self), self.name, max_length)
        super().save(*args, **kwargs)
