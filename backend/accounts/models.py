from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Account of an establishment's manager.

    The public browses without an account; staff users run the platform through the Django admin.
    """

    email = models.EmailField("e-mail", unique=True)
