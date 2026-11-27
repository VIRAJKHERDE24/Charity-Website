from django.contrib import admin
from .models import Project, ProjectUpdate, ProjectMedia, ProjectLocation


class ProjectMediaInline(admin.TabularInline):
    model = ProjectMedia
    extra = 0
    fields = ['media_type', 'file', 'caption', 'order']


class ProjectUpdateInline(admin.StackedInline):
    model = ProjectUpdate
    extra = 0
    fields = ['title', 'content', 'created_at']
    readonly_fields = ['created_at']


class ProjectLocationInline(admin.StackedInline):
    model = ProjectLocation
    extra = 0
    fields = ['address', 'city', 'state', 'country', 'latitude', 'longitude']


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ['title', 'status', 'goal_amount', 'raised_amount', 'is_featured', 'created_at']
    list_filter = ['status', 'is_featured']   # ← only safe fields
    search_fields = ['title', 'description']
    readonly_fields = ['slug', 'raised_amount', 'created_at', 'updated_at']
    inlines = [ProjectLocationInline, ProjectMediaInline, ProjectUpdateInline]


@admin.register(ProjectLocation)
class ProjectLocationAdmin(admin.ModelAdmin):
    list_display = ['project', 'city', 'country']
    search_fields = ['city', 'country', 'project__title']


@admin.register(ProjectUpdate)
class ProjectUpdateAdmin(admin.ModelAdmin):
    list_display = ['project', 'title', 'created_at']
    search_fields = ['title', 'project__title']
    readonly_fields = ['created_at']


@admin.register(ProjectMedia)
class ProjectMediaAdmin(admin.ModelAdmin):
    list_display = ['project', 'media_type', 'caption', 'order']
    list_filter = ['media_type']