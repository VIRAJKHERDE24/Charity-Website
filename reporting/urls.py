# reporting/urls.py

from django.urls import path
from . import views

urlpatterns = [
    path('reports/summary/',        views.SummaryReportView.as_view()),
    path('reports/donations/',      views.DonationReportView.as_view()),
    path('reports/volunteers/',     views.VolunteerReportView.as_view()),
    path('reports/projects/',       views.ProjectReportView.as_view()),
    path('reports/beneficiaries/',  views.BeneficiaryReportView.as_view()),
    path('reports/export/',         views.ExportReportView.as_view()),
]