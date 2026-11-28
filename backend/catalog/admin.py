from django.contrib import admin

from catalog.models import Category, Establishment, Neighborhood, Promotion


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Neighborhood)
class NeighborhoodAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}


class PromotionInline(admin.TabularInline):
    model = Promotion
    extra = 0
    fields = ("title", "promo_price", "starts_on", "ends_on", "is_active")
    show_change_link = True


@admin.register(Establishment)
class EstablishmentAdmin(admin.ModelAdmin):
    list_display = ("name", "neighborhood", "owner", "created_at")
    list_filter = ("neighborhood", "categories")
    list_select_related = ("neighborhood", "owner")
    search_fields = ("name", "address", "owner__username", "owner__email")
    prepopulated_fields = {"slug": ("name",)}
    autocomplete_fields = ("owner",)
    filter_horizontal = ("categories",)
    inlines = (PromotionInline,)


@admin.register(Promotion)
class PromotionAdmin(admin.ModelAdmin):
    list_display = ("title", "establishment", "promo_price", "starts_on", "ends_on", "is_active")
    list_filter = ("is_active", "establishment__neighborhood")
    list_select_related = ("establishment",)
    search_fields = ("title", "description", "establishment__name")
    autocomplete_fields = ("establishment",)
    date_hierarchy = "starts_on"
