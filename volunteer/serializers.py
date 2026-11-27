# apps/volunteers/serializers.py

from rest_framework import serializers
from .models import VolunteerProfile, VolunteerAssignment, VolunteerHours
from datetime import date


class VolunteerProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    email     = serializers.SerializerMethodField()

    class Meta:
        model  = VolunteerProfile
        fields = [
            'id', 'full_name', 'email', 'bio', 'skills',
            'availability', 'city', 'country', 'status',
            'total_hours', 'created_at',
        ]
        read_only_fields = ['status', 'total_hours', 'created_at']

    def get_full_name(self, obj):
        return obj.user.full_name

    def get_email(self, obj):
        return obj.user.email


class VolunteerAssignmentSerializer(serializers.ModelSerializer):
    volunteer_name = serializers.SerializerMethodField()
    project_title  = serializers.SerializerMethodField()

    class Meta:
        model  = VolunteerAssignment
        fields = [
            'id', 'volunteer', 'volunteer_name',
            'project', 'project_title',
            'role', 'status', 'joined_at',
        ]
        read_only_fields = ['status', 'joined_at']

    def get_volunteer_name(self, obj):
        return obj.volunteer.user.full_name

    def get_project_title(self, obj):
        return obj.project.title


class VolunteerHoursSerializer(serializers.ModelSerializer):
    volunteer_name = serializers.SerializerMethodField()
    project_title  = serializers.SerializerMethodField()

    class Meta:
        model  = VolunteerHours
        fields = [
            'id', 'volunteer', 'volunteer_name',
            'project', 'project_title',
            'date', 'hours', 'description',
            'status', 'approved_by', 'created_at',
        ]
        read_only_fields = ['volunteer','status', 'approved_by', 'created_at']

    def get_volunteer_name(self, obj):
        return obj.volunteer.user.full_name

    def get_project_title(self, obj):
        return obj.project.title

    def validate_hours(self, value):
        if value <= 0:
            raise serializers.ValidationError('Hours must be greater than zero.')
        if value > 24:
            raise serializers.ValidationError('Cannot log more than 24 hours at once.')
        return value

    def validate_date(self, value):
        if value > date.today():
            raise serializers.ValidationError('Cannot log hours for a future date.')
        return value