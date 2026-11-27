from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from accounts.models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "email", "is_staff", "is_active", "date_joined")
    add_fieldsets = (*BaseUserAdmin.add_fieldsets, ("Contato", {"fields": ("email",)}))
