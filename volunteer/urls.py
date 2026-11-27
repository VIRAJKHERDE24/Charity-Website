# apps/volunteers/urls.py
print("===== volunteer.urls LOADED =====")
from django.urls import path
from . import views

urlpatterns = [
    # Profile
    path('volunteers/register/',           views.VolunteerRegisterView.as_view()),
    path('volunteers/',                    views.VolunteerListView.as_view()),
    path('volunteers/me/',                 views.MyVolunteerProfileView.as_view()),
    path('volunteers/<int:pk>/',           views.VolunteerDetailView.as_view()),
    path('volunteers/<int:pk>/approve/',   views.VolunteerApproveView.as_view()),
    path('volunteers/<int:pk>/deactivate/',views.VolunteerDeactivateView.as_view()),
    path('volunteers/<int:pk>/activate/', views.VolunteerActivateView.as_view()),

    # Assignments
    path('assignments/',                                views.AssignmentListCreateView.as_view()),
    path('assignments/<int:pk>/<str:action>/',          views.AssignmentDetailView.as_view()),

    # Hours
    path('hours/',                                      views.HoursListCreateView.as_view()),
    path('hours/<int:pk>/<str:action>/',                views.HoursActionView.as_view()),
]