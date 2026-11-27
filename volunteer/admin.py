# volunteer/admin.py

from django.contrib import admin
from .models import VolunteerProfile, VolunteerAssignment, VolunteerHours


@admin.register(VolunteerProfile)
class VolunteerProfileAdmin(admin.ModelAdmin):
    list_display  = ['user', 'status', 'city', 'total_hours', 'created_at']
    list_filter   = ['status']
    search_fields = ['user__email', 'user__first_name', 'user__last_name']


@admin.register(VolunteerAssignment)
class VolunteerAssignmentAdmin(admin.ModelAdmin):
    list_display  = ['volunteer', 'project', 'role', 'status', 'joined_at']
    list_filter   = ['status']
    search_fields = ['volunteer__user__email', 'project__title']


@admin.register(VolunteerHours)
class VolunteerHoursAdmin(admin.ModelAdmin):
    list_display  = ['volunteer', 'project', 'date', 'hours', 'status']
    list_filter   = ['status']
    search_fields = ['volunteer__user__email']

