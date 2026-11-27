# apps/donations/urls.py

from django.urls import path
from . import views

urlpatterns = [
    path('donations/initiate/',     views.InitiateDonationView.as_view()),
    path('donations/verify/',       views.VerifyPaymentView.as_view()),
    path('donations/offline/',      views.OfflineDonationView.as_view()),
    path('donations/my/',           views.MyDonationsView.as_view()),
    path('donations/stats/',        views.DonationStatsView.as_view()),
    path('donations/',              views.DonationListView.as_view()),
    path('donations/<int:pk>/',     views.DonationDetailView.as_view()),
    
]