from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db.models import Count, Q
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import AllowAny

from .models import (
    Beneficiary, BeneficiaryProject, BeneficiaryDocument,
    BeneficiaryProgressUpdate, BeneficiaryNeed,
)
from .serializers import (
    BeneficiaryListSerializer, BeneficiaryDetailSerializer, BeneficiaryWriteSerializer,
    BeneficiaryProgressUpdateSerializer, BeneficiaryNeedSerializer,
    BeneficiaryDocumentSerializer, BeneficiaryProjectSerializer,
    ReassignCaseWorkerSerializer, BulkAssignProjectSerializer,
)
from core.permissions import IsAdmin
import logging

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────
#  BENEFICIARY LIST & CREATE
# ─────────────────────────────────────────

class BeneficiaryListCreateView(APIView):
    """
    GET  /api/beneficiaries/   → list all beneficiaries
    POST /api/beneficiaries/   → create beneficiary
    """
    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdmin()]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        qs = (
            Beneficiary.objects
            .select_related('case_worker')
            .prefetch_related('projects')
            .annotate(
                active_project_count=Count(
                    'projects',
                    filter=Q(projects__status='active')
                )
            )
        )

        # Filtering
        status_f = request.query_params.get('status')
        gender   = request.query_params.get('gender')
        country  = request.query_params.get('country')
        search   = request.query_params.get('search')
        project  = request.query_params.get('project')          

        if status_f:
            qs = qs.filter(status=status_f)
        if gender:
            qs = qs.filter(gender=gender)
        if country:
            qs = qs.filter(country__icontains=country)
        if project:                                               # ← add this block
            qs = qs.filter(projects__id=project)
        if search:
            qs = qs.filter(
        Q(first_name__icontains=search) |
        Q(last_name__icontains=search) |
        Q(contact_email__icontains=search) |
        Q(contact_phone__icontains=search) |
        Q(national_id__icontains=search)
          )
        if project:
            qs = qs.filter(projects__id=project).distinct()   

        serializer = BeneficiaryListSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data)

    def post(self, request):
        serializer = BeneficiaryWriteSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            beneficiary = serializer.save(created_by=request.user)
            out = BeneficiaryDetailSerializer(beneficiary, context={'request': request})
            return Response(out.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────
#  BENEFICIARY DETAIL
# ─────────────────────────────────────────

class BeneficiaryDetailView(APIView):
    """
    GET    /api/beneficiaries/<pk>/
    PATCH  /api/beneficiaries/<pk>/
    DELETE /api/beneficiaries/<pk>/  → soft delete
    """
    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdmin()]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self, pk):
        return get_object_or_404(
            Beneficiary.objects.select_related('case_worker').prefetch_related('projects'),
            pk=pk
        )

    def get(self, request, pk):
        beneficiary = self.get_object(pk)
        serializer = BeneficiaryDetailSerializer(beneficiary, context={'request': request})
        return Response(serializer.data)

    def patch(self, request, pk):
        beneficiary = self.get_object(pk)
        serializer = BeneficiaryWriteSerializer(
            beneficiary, data=request.data, partial=True, context={'request': request}
        )
        if serializer.is_valid():
            beneficiary = serializer.save(updated_by=request.user)
            out = BeneficiaryDetailSerializer(beneficiary, context={'request': request})
            return Response(out.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        beneficiary = self.get_object(pk)
        beneficiary.delete()  # soft delete via SoftDeleteModel
        return Response({'detail': 'Beneficiary deleted.'}, status=status.HTTP_204_NO_CONTENT)


# ─────────────────────────────────────────
#  BENEFICIARY STATS
# ─────────────────────────────────────────

class BeneficiaryStatsView(APIView):
    """GET /api/beneficiaries/stats/"""
    permission_classes = [IsAdmin]

    def get(self, request):
        qs = Beneficiary.objects.all()
        return Response({
            'total':           qs.count(),
            'active':          qs.filter(status='active').count(),
            'graduated':       qs.filter(status='graduated').count(),
            'no_case_worker':  qs.filter(case_worker__isnull=True).count(),
            'by_status':       list(qs.values('status').annotate(count=Count('id')).order_by('status')),
            'by_gender':       list(qs.values('gender').annotate(count=Count('id')).order_by('gender')),
            'top_countries':   list(qs.values('country').annotate(count=Count('id')).order_by('-count')[:10]),
        })


# ─────────────────────────────────────────
#  RESTORE SOFT-DELETED
# ─────────────────────────────────────────

class BeneficiaryRestoreView(APIView):
    """POST /api/beneficiaries/<pk>/restore/"""
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        try:
            beneficiary = Beneficiary.all_objects.get(pk=pk)
        except Beneficiary.DoesNotExist:
            return Response({'error': 'Beneficiary not found.'}, status=status.HTTP_404_NOT_FOUND)

        if not beneficiary.deleted_at:
            return Response({'error': 'Beneficiary is not deleted.'}, status=status.HTTP_400_BAD_REQUEST)

        beneficiary.restore()
        return Response({'message': f'{beneficiary.full_name} restored successfully.'})


# ─────────────────────────────────────────
#  PROGRESS UPDATES
# ─────────────────────────────────────────

class BeneficiaryProgressListCreateView(APIView):
    """
    GET  /api/beneficiaries/<pk>/progress/
    POST /api/beneficiaries/<pk>/progress/
    """
    permission_classes = [IsAdmin]

    def get(self, request, pk):
        beneficiary = get_object_or_404(Beneficiary, pk=pk)
        updates = beneficiary.progress_updates.select_related('created_by', 'project').all()
        serializer = BeneficiaryProgressUpdateSerializer(updates, many=True)
        return Response(serializer.data)

    def post(self, request, pk):
        beneficiary = get_object_or_404(Beneficiary, pk=pk)
        serializer = BeneficiaryProgressUpdateSerializer(data=request.data)
        if serializer.is_valid():
            update = serializer.save(beneficiary=beneficiary, created_by=request.user)
            return Response(
                BeneficiaryProgressUpdateSerializer(update).data,
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class BeneficiaryProgressDetailView(APIView):
    """
    PATCH  /api/beneficiaries/<pk>/progress/<update_pk>/
    DELETE /api/beneficiaries/<pk>/progress/<update_pk>/
    """
    permission_classes = [IsAdmin]

    def get_object(self, pk, update_pk):
        beneficiary = get_object_or_404(Beneficiary, pk=pk)
        return get_object_or_404(BeneficiaryProgressUpdate, pk=update_pk, beneficiary=beneficiary)

    def patch(self, request, pk, update_pk):
        update = self.get_object(pk, update_pk)
        serializer = BeneficiaryProgressUpdateSerializer(update, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk, update_pk):
        update = self.get_object(pk, update_pk)
        update.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─────────────────────────────────────────
#  NEEDS
# ─────────────────────────────────────────

class BeneficiaryNeedListCreateView(APIView):
    """
    GET  /api/beneficiaries/<pk>/needs/
    POST /api/beneficiaries/<pk>/needs/
    """
    permission_classes = [IsAdmin]

    def get(self, request, pk):
        beneficiary = get_object_or_404(Beneficiary, pk=pk)
        serializer = BeneficiaryNeedSerializer(beneficiary.structured_needs.all(), many=True)
        return Response(serializer.data)

    def post(self, request, pk):
        beneficiary = get_object_or_404(Beneficiary, pk=pk)
        serializer = BeneficiaryNeedSerializer(data=request.data)
        if serializer.is_valid():
            need = serializer.save(beneficiary=beneficiary, created_by=request.user)
            return Response(BeneficiaryNeedSerializer(need).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class BeneficiaryNeedDetailView(APIView):
    """
    PATCH  /api/beneficiaries/<pk>/needs/<need_pk>/
    DELETE /api/beneficiaries/<pk>/needs/<need_pk>/
    """
    permission_classes = [IsAdmin]

    def get_object(self, pk, need_pk):
        beneficiary = get_object_or_404(Beneficiary, pk=pk)
        return get_object_or_404(BeneficiaryNeed, pk=need_pk, beneficiary=beneficiary)

    def patch(self, request, pk, need_pk):
        need = self.get_object(pk, need_pk)
        serializer = BeneficiaryNeedSerializer(need, data=request.data, partial=True)
        if serializer.is_valid():
            if serializer.validated_data.get('status') == 'fulfilled' and not need.fulfilled_at:
                serializer.save(fulfilled_at=timezone.now())
            else:
                serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk, need_pk):
        need = self.get_object(pk, need_pk)
        need.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─────────────────────────────────────────
#  DOCUMENTS
# ─────────────────────────────────────────

class BeneficiaryDocumentListCreateView(APIView):
    """
    GET  /api/beneficiaries/<pk>/documents/
    POST /api/beneficiaries/<pk>/documents/
    """
    permission_classes = [IsAdmin]
    parser_classes = [MultiPartParser, FormParser]

    def get(self, request, pk):
        beneficiary = get_object_or_404(Beneficiary, pk=pk)
        qs = beneficiary.documents.select_related('created_by').all()
        if request.user.role != 'admin':
            if beneficiary.case_worker != request.user:
                qs = qs.filter(is_confidential=False)
        serializer = BeneficiaryDocumentSerializer(qs, many=True)
        return Response(serializer.data)

    def post(self, request, pk):
        beneficiary = get_object_or_404(Beneficiary, pk=pk)
        serializer = BeneficiaryDocumentSerializer(data=request.data)
        if serializer.is_valid():
            doc = serializer.save(beneficiary=beneficiary, created_by=request.user)
            return Response(BeneficiaryDocumentSerializer(doc).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class BeneficiaryDocumentDeleteView(APIView):
    """DELETE /api/beneficiaries/<pk>/documents/<doc_pk>/"""
    permission_classes = [IsAdmin]

    def delete(self, request, pk, doc_pk):
        beneficiary = get_object_or_404(Beneficiary, pk=pk)
        doc = get_object_or_404(BeneficiaryDocument, pk=doc_pk, beneficiary=beneficiary)
        doc.file.delete(save=False)
        doc.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─────────────────────────────────────────
#  PROJECT ASSIGNMENT
# ─────────────────────────────────────────

class BeneficiaryAssignProjectView(APIView):
    """POST /api/beneficiaries/<pk>/assign-project/"""
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        beneficiary = get_object_or_404(Beneficiary, pk=pk)
        project_id = request.data.get('project_id')
        if not project_id:
            return Response({'error': 'project_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        from projects.models import Project
        project = get_object_or_404(Project, id=project_id, status='active')

        membership, created = BeneficiaryProject.objects.get_or_create(
            beneficiary=beneficiary,
            project=project,
            defaults={
                'created_by': request.user,
                'outcome_notes': request.data.get('outcome_notes', '')
            },
        )
        if not created:
            return Response(
                {'error': 'Beneficiary already enrolled in this project.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        return Response(BeneficiaryProjectSerializer(membership).data, status=status.HTTP_201_CREATED)


class BeneficiaryRemoveProjectView(APIView):
    """POST /api/beneficiaries/<pk>/remove-project/"""
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        beneficiary = get_object_or_404(Beneficiary, pk=pk)
        membership = get_object_or_404(
            BeneficiaryProject,
            beneficiary=beneficiary,
            project_id=request.data.get('project_id')
        )
        membership.outcome = request.data.get('outcome', 'completed')
        membership.outcome_notes = request.data.get('outcome_notes', '')
        membership.exited_at = timezone.now().date()
        membership.save(update_fields=['outcome', 'outcome_notes', 'exited_at'])
        return Response({'message': 'Beneficiary exited project.', 'outcome': membership.outcome})


class BeneficiaryBulkAssignProjectView(APIView):
    """POST /api/beneficiaries/bulk-assign-project/"""
    permission_classes = [IsAdmin]

    def post(self, request):
        serializer = BulkAssignProjectSerializer(data=request.data)
        if serializer.is_valid():
            from projects.models import Project
            project = get_object_or_404(Project, id=serializer.validated_data['project_id'])
            beneficiaries = Beneficiary.objects.filter(
                id__in=serializer.validated_data['beneficiary_ids']
            )
            created_count, skipped_count = 0, 0
            for b in beneficiaries:
                _, created = BeneficiaryProject.objects.get_or_create(
                    beneficiary=b, project=project,
                    defaults={'created_by': request.user}
                )
                if created:
                    created_count += 1
                else:
                    skipped_count += 1

            return Response({
                'message': f'Enrolled {created_count} beneficiaries. {skipped_count} already enrolled.',
                'enrolled': created_count,
                'skipped': skipped_count,
            })
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────
#  CASE WORKER REASSIGNMENT
# ─────────────────────────────────────────

class BeneficiaryReassignCaseWorkerView(APIView):
    """POST /api/beneficiaries/<pk>/reassign-case-worker/"""
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        beneficiary = get_object_or_404(Beneficiary, pk=pk)
        serializer = ReassignCaseWorkerSerializer(data=request.data)
        if serializer.is_valid():
            from users.models import CustomUser
            new_worker = get_object_or_404(CustomUser, id=serializer.validated_data['case_worker_id'])
            beneficiary.case_worker = new_worker
            beneficiary.updated_by = request.user
            beneficiary.save(update_fields=['case_worker', 'updated_by'])
            return Response({'message': f'Reassigned to {new_worker.full_name}.'})
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)