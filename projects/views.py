from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, filters
from rest_framework.permissions import IsAuthenticated, AllowAny
from .models import Project, ProjectUpdate, ProjectMedia,ProjectLocation
from .serializers import (
    ProjectSerializer, ProjectListSerializer,
    ProjectUpdateSerializer, ProjectMediaSerializer,ProjectLocationSerializer
)
from .permissions import IsAdminOrReadOnly, IsAdminOrPostAuthor
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser


# ─────────────────────────────────────────
#  PROJECTS
# ─────────────────────────────────────────
@method_decorator(csrf_exempt, name='dispatch')
class ProjectListCreateView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    """
    GET  /api/projects/       → list all projects
    POST /api/projects/       → create a project (admin only)
    """
    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminOrReadOnly()]

    def get(self, request):
        queryset = Project.objects.select_related('created_by','location').prefetch_related('media', 'updates')

        # Filtering
        status_filter = request.query_params.get('status')
        is_featured   = request.query_params.get('is_featured')
        city          = request.query_params.get('city')
        country       = request.query_params.get('country')
        search        = request.query_params.get('search')

        if status_filter:
            queryset = queryset.filter(status=status_filter)
        if is_featured is not None:
            queryset = queryset.filter(is_featured=is_featured.lower() == 'true')
        if city:
            queryset = queryset.filter(location__city__icontains=city)
        if country:
            queryset = queryset.filter(location__country__icontains=country)
        if search:
            from django.db.models import Q
            queryset = queryset.filter(
                Q(title__icontains=search) |
                Q(description__icontains=search) |
                Q(location__city__icontains=search) |
                Q(location__country__icontains=search)
            )

        # Ordering
        ordering = request.query_params.get('ordering', '-created_at')
        allowed_ordering = ['created_at', '-created_at', 'goal_amount',
                            '-goal_amount', 'raised_amount', '-raised_amount',
                            'end_date', '-end_date']
        if ordering in allowed_ordering:
            queryset = queryset.order_by(ordering)

        serializer = ProjectListSerializer(queryset, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = ProjectSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save(created_by=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ProjectDetailView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    """
    GET    /api/projects/<pk>/   → retrieve a project
    PATCH  /api/projects/<pk>/   → update a project (admin only)
    DELETE /api/projects/<pk>/   → delete a project (admin only)
    """
    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminOrReadOnly()]

    def get_object(self, pk):
        return get_object_or_404(
            Project.objects.select_related('created_by','location').prefetch_related('media', 'updates'),
            pk=pk
        )

    def get(self, request, pk):
        project = self.get_object(pk)
        serializer = ProjectSerializer(project, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request, pk):
        project = self.get_object(pk)
        serializer = ProjectSerializer(project, data=request.data,
                                       partial=True, context={'request': request})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        project = self.get_object(pk)
        project.delete()
        return Response({'detail': 'Project deleted successfully.'},
                        status=status.HTTP_204_NO_CONTENT)


class ProjectFeaturedView(APIView):
    """
    GET /api/projects/featured/  → list featured active projects
    """
    permission_classes = [AllowAny]

    def get(self, request):
        queryset = Project.objects.filter(is_featured=True, status='active')
        serializer = ProjectListSerializer(queryset, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class ProjectStatsView(APIView):
    """
    GET /api/projects/<pk>/stats/  → get project stats
    """
    permission_classes = [AllowAny]

    def get(self, request, pk):
        project = get_object_or_404(Project, pk=pk)
        return Response({
            'goal_amount':         project.goal_amount,
            'raised_amount':       project.raised_amount,
            'progress_percentage': project.progress_percentage,
            'is_goal_reached':     project.is_goal_reached,
            'volunteer_count':     project.volunteers.count() if hasattr(project, 'volunteers') else 0,
        }, status=status.HTTP_200_OK)


# ─────────────────────────────────────────
#  PROJECT UPDATES
# ─────────────────────────────────────────
@method_decorator(csrf_exempt, name='dispatch')
class ProjectUpdateListCreateView(APIView):
    """
    GET  /api/projects/<project_pk>/updates/   → list updates
    POST /api/projects/<project_pk>/updates/   → create update (admin only)
    """
    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminOrPostAuthor()]

    def get(self, request, project_pk):
        project = get_object_or_404(Project, pk=project_pk)
        updates = ProjectUpdate.objects.filter(project=project).select_related('posted_by')
        serializer = ProjectUpdateSerializer(updates, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, project_pk):
        project = get_object_or_404(Project, pk=project_pk)
        serializer = ProjectUpdateSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save(posted_by=request.user, project=project)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ProjectUpdateDetailView(APIView):
    """
    GET    /api/projects/<project_pk>/updates/<pk>/
    PATCH  /api/projects/<project_pk>/updates/<pk>/
    DELETE /api/projects/<project_pk>/updates/<pk>/
    """
    permission_classes = [IsAdminOrPostAuthor]

    def get_object(self, project_pk, pk):
        return get_object_or_404(ProjectUpdate, pk=pk, project_id=project_pk)

    def get(self, request, project_pk, pk):
        update = self.get_object(project_pk, pk)
        serializer = ProjectUpdateSerializer(update, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request, project_pk, pk):
        update = self.get_object(project_pk, pk)
        serializer = ProjectUpdateSerializer(update, data=request.data,
                                             partial=True, context={'request': request})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, project_pk, pk):
        update = self.get_object(project_pk, pk)
        update.delete()
        return Response({'detail': 'Update deleted successfully.'},
                        status=status.HTTP_204_NO_CONTENT)


# ─────────────────────────────────────────
#  PROJECT MEDIA
# ─────────────────────────────────────────
@method_decorator(csrf_exempt, name='dispatch')
class ProjectMediaListCreateView(APIView):
    """
    GET  /api/projects/<project_pk>/media/   → list media
    POST /api/projects/<project_pk>/media/   → upload media (admin only)
    """
    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminOrReadOnly()]

    def get(self, request, project_pk):
        project = get_object_or_404(Project, pk=project_pk)
        media = ProjectMedia.objects.filter(project=project)
        serializer = ProjectMediaSerializer(media, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, project_pk):
        project = get_object_or_404(Project, pk=project_pk)
        serializer = ProjectMediaSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save(project=project)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ProjectMediaDetailView(APIView):
    """
    DELETE /api/projects/<project_pk>/media/<pk>/
    """
    permission_classes = [IsAdminOrReadOnly]

    def get_object(self, project_pk, pk):
        return get_object_or_404(ProjectMedia, pk=pk, project_id=project_pk)

    def get(self, request, project_pk, pk):
        media = self.get_object(project_pk, pk)
        serializer = ProjectMediaSerializer(media, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def delete(self, request, project_pk, pk):
        media = self.get_object(project_pk, pk)
        media.delete()
        return Response({'detail': 'Media deleted successfully.'},
                        status=status.HTTP_204_NO_CONTENT)
    

class ProjectLocationView(APIView):
    """
    GET  /api/projects/<pk>/location/  → get location
    POST /api/projects/<pk>/location/  → add location (admin only)
    PATCH /api/projects/<pk>/location/ → update location (admin only)
    """
    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminOrReadOnly()]

    def get(self, request, pk):
        project = get_object_or_404(Project, pk=pk)
        try:
            location = project.location
            serializer = ProjectLocationSerializer(location)
            return Response(serializer.data)
        except ProjectLocation.DoesNotExist:
            return Response({'detail': 'No location set.'}, status=status.HTTP_404_NOT_FOUND)

    def post(self, request, pk):
        project = get_object_or_404(Project, pk=pk)
        if hasattr(project, 'location'):
            return Response({'detail': 'Location already exists. Use PATCH to update.'},
                            status=status.HTTP_400_BAD_REQUEST)
        serializer = ProjectLocationSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(project=project)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, pk):
        project = get_object_or_404(Project, pk=pk)
        location = get_object_or_404(ProjectLocation, project=project)
        serializer = ProjectLocationSerializer(location, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)