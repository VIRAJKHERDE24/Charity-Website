from django.urls import path
from .views import (
    ProjectListCreateView, ProjectDetailView,
    ProjectFeaturedView, ProjectStatsView,
    ProjectUpdateListCreateView, ProjectUpdateDetailView,
    ProjectMediaListCreateView, ProjectMediaDetailView,ProjectLocationView
)

urlpatterns = [
    path('projects/', ProjectListCreateView.as_view(), name='project-list'),
    path('projects/featured/', ProjectFeaturedView.as_view(), name='project-featured'),
    path('projects/<int:pk>/', ProjectDetailView.as_view(), name='project-detail'),
    path('projects/<int:pk>/stats/', ProjectStatsView.as_view(), name='project-stats'),
    path('projects/<int:project_pk>/updates/', ProjectUpdateListCreateView.as_view(), name='project-updates'),
    path('projects/<int:project_pk>/updates/<int:pk>/', ProjectUpdateDetailView.as_view(), name='project-update-detail'),
    path('projects/<int:project_pk>/media/', ProjectMediaListCreateView.as_view(), name='project-media'),
    path('projects/<int:project_pk>/media/<int:pk>/', ProjectMediaDetailView.as_view(), name='project-media-detail'),
     path('projects/<int:pk>/location/', ProjectLocationView.as_view(), name='project-location'),

]