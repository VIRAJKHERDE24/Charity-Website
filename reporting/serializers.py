# reporting/serializers.py

from rest_framework import serializers


class DonationReportSerializer(serializers.Serializer):
    total_raised        = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_donations     = serializers.IntegerField()
    average_donation    = serializers.DecimalField(max_digits=12, decimal_places=2)
    online_count        = serializers.IntegerField()
    offline_count       = serializers.IntegerField()
    online_total        = serializers.DecimalField(max_digits=12, decimal_places=2)
    offline_total       = serializers.DecimalField(max_digits=12, decimal_places=2)
    by_currency         = serializers.ListField()
    by_project          = serializers.ListField()
    by_month            = serializers.ListField()
    top_donors          = serializers.ListField()


class VolunteerReportSerializer(serializers.Serializer):
    total_volunteers      = serializers.IntegerField()
    active_volunteers     = serializers.IntegerField()
    pending_volunteers    = serializers.IntegerField()
    total_hours_logged    = serializers.DecimalField(max_digits=10, decimal_places=2)
    total_hours_approved  = serializers.DecimalField(max_digits=10, decimal_places=2)
    hours_by_project      = serializers.ListField()
    hours_by_volunteer    = serializers.ListField()
    assignments_by_status = serializers.ListField()


class ProjectReportSerializer(serializers.Serializer):
    total_projects      = serializers.IntegerField()
    active_projects     = serializers.IntegerField()
    completed_projects  = serializers.IntegerField()
    total_goal_amount   = serializers.DecimalField(max_digits=14, decimal_places=2)
    total_raised_amount = serializers.DecimalField(max_digits=14, decimal_places=2)
    by_status           = serializers.ListField()
    by_location          = serializers.ListField()
    progress_summary    = serializers.ListField()


class BeneficiaryReportSerializer(serializers.Serializer):
    total_beneficiaries = serializers.IntegerField()
    active_count        = serializers.IntegerField()
    completed_count     = serializers.IntegerField()
    by_gender           = serializers.ListField()
    by_location          = serializers.ListField()
    by_project          = serializers.ListField()
    by_status           = serializers.ListField()


class SummaryReportSerializer(serializers.Serializer):
    """Top-level dashboard summary — all numbers in one call"""
    total_raised        = serializers.DecimalField(max_digits=14, decimal_places=2)
    total_donations     = serializers.IntegerField()
    total_volunteers    = serializers.IntegerField()
    active_volunteers   = serializers.IntegerField()
    total_projects      = serializers.IntegerField()
    active_projects     = serializers.IntegerField()
    total_beneficiaries = serializers.IntegerField()
    active_beneficiaries= serializers.IntegerField()
    total_hours_approved= serializers.DecimalField(max_digits=10, decimal_places=2)
    recent_donations    = serializers.ListField()
    recent_projects     = serializers.ListField()