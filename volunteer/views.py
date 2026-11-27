# apps/volunteers/views.py

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db.models import Sum

from .models import VolunteerProfile, VolunteerAssignment, VolunteerHours
from .serializers import (
    VolunteerProfileSerializer,
    VolunteerAssignmentSerializer,
    VolunteerHoursSerializer,
)
from core.permissions import IsAdminOnly

from communications.utils import send_email, create_notification


# ── Volunteer Profile ──────────────────────────────────────────────────────

class VolunteerRegisterView(APIView):
    """POST — volunteer registers their profile"""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if hasattr(request.user, 'volunteer_profile'):
            return Response(
                {'error': 'Volunteer profile already exists.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        serializer = VolunteerProfileSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class VolunteerListView(APIView):
    """GET — admin lists all volunteers"""
    permission_classes = [IsAdminOnly]

    def get(self, request):
        volunteers = VolunteerProfile.objects.select_related('user').all()

        # Optional filters
        status_filter = request.query_params.get('status')
        if status_filter:
            volunteers = volunteers.filter(status=status_filter)

        serializer = VolunteerProfileSerializer(volunteers, many=True)
        return Response(serializer.data)


class VolunteerDetailView(APIView):
    """GET, PATCH — get or update a volunteer profile"""
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        volunteer  = get_object_or_404(VolunteerProfile, pk=pk)
        serializer = VolunteerProfileSerializer(volunteer)
        return Response(serializer.data)

    def patch(self, request, pk):
        volunteer = get_object_or_404(VolunteerProfile, pk=pk)

        # Only owner or admin can update
        if volunteer.user != request.user and request.user.role != 'admin':
            return Response({'error': 'Not allowed.'}, status=status.HTTP_403_FORBIDDEN)

        serializer = VolunteerProfileSerializer(volunteer, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# class MyVolunteerProfileView(APIView):
#     """GET — logged in volunteer sees their own profile"""
#     permission_classes = [IsAuthenticated]

#     def get(self, request):
#         try:
#             profile    = request.user.volunteer_profile
#             serializer = VolunteerProfileSerializer(profile)
#             return Response(serializer.data)
#         except VolunteerProfile.DoesNotExist:
#             return Response(
#                 {'error': 'No volunteer profile found.'},
#                 status=status.HTTP_404_NOT_FOUND
#             )

class MyVolunteerProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        print("User:", request.user)
        print("Authenticated:", request.user.is_authenticated)

        try:
            profile = request.user.volunteer_profile
            serializer = VolunteerProfileSerializer(profile)
            return Response(serializer.data)
        except VolunteerProfile.DoesNotExist:
            print("Volunteer profile does not exist")
            return Response(
                {"error": "No volunteer profile found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        
class VolunteerApproveView(APIView):
    permission_classes = [IsAdminOnly]

    def post(self, request, pk):
        volunteer        = get_object_or_404(VolunteerProfile, pk=pk)
        volunteer.status = 'active'
        volunteer.save(update_fields=['status'])

        # ── Notify volunteer ───────────────────────────────────────────────
        user = volunteer.user
        if user.email:
            send_email(
                recipient_email=user.email,
                subject='Your Volunteer Application is Approved!',
                body_html=f"""
                <h2>Welcome to the Team!</h2>
                <p>Dear {user.get_full_name()},</p>
                <p>Your volunteer application has been approved.
                You can now be assigned to projects.</p>
                """,
            )
        create_notification(
            recipient=user,
            notification_type='volunteer_approved',
            title='Volunteer Application Approved',
            message='Your application is approved. You can now be assigned to projects.',
            action_url='/volunteer/profile',
        )

        return Response({'message': f'{user.get_full_name()} approved.'})


class VolunteerDeactivateView(APIView):
    """POST — admin deactivates a volunteer"""
    permission_classes = [IsAdminOnly]

    def post(self, request, pk):
        volunteer        = get_object_or_404(VolunteerProfile, pk=pk)
        volunteer.status = 'inactive'
        volunteer.save(update_fields=['status'])
        user = volunteer.user
        user.is_active = False
        user.save(update_fields=["is_active"])
        return Response({'message': f'{volunteer.user.full_name} deactivated.'})
    
    
class VolunteerActivateView(APIView):
    """POST — admin activates a volunteer"""
    permission_classes = [IsAdminOnly]

    def post(self, request, pk):
        volunteer = get_object_or_404(VolunteerProfile, pk=pk)

        volunteer.status = "active"
        volunteer.save(update_fields=["status"])
        user = volunteer.user
        user.is_active = True
        user.save(update_fields=["is_active"])

        return Response(
            {
                "message": f"{volunteer.user.full_name} activated."
            }
        )


# ── Assignments ────────────────────────────────────────────────────────────

class AssignmentListCreateView(APIView):
    """
    GET  — list assignments (admin sees all, volunteer sees own)
    POST — admin assigns a volunteer to a project
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role == 'admin':
            assignments = VolunteerAssignment.objects.select_related(
                'volunteer__user', 'project'
            ).all()
        else:
            try:
                profile     = request.user.volunteer_profile
                assignments = profile.assignments.select_related('project')
            except VolunteerProfile.DoesNotExist:
                return Response([])

        serializer = VolunteerAssignmentSerializer(assignments, many=True)
        return Response(serializer.data)

    def post(self, request):
        if request.user.role != 'admin':
            return Response({'error': 'Only admins can assign volunteers.'}, status=status.HTTP_403_FORBIDDEN)

        serializer = VolunteerAssignmentSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AssignmentDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk, action):
        assignment = get_object_or_404(VolunteerAssignment, pk=pk)

        if action == 'approve':
            if request.user.role != 'admin':
                return Response({'error': 'Not allowed.'}, status=status.HTTP_403_FORBIDDEN)
            assignment.status = 'active'
            assignment.save(update_fields=['status'])

            # ── Notify volunteer of assignment ─────────────────────────────
            user    = assignment.volunteer.user
            project = assignment.project
            if user.email:
                send_email(
                    recipient_email=user.email,
                    subject=f'You have been assigned to {project.title}',
                    body_html=f"""
                    <h2>New Project Assignment</h2>
                    <p>Dear {user.get_full_name()},</p>
                    <p>You have been assigned to
                    <strong>{project.title}</strong>
                    as <strong>{assignment.role or 'Volunteer'}</strong>.</p>
                    """,
                )
            create_notification(
                recipient=user,
                notification_type='volunteer_assigned',
                title=f'Assigned to {project.title}',
                message=f'You have been assigned as {assignment.role or "Volunteer"}.',
                action_url=f'/projects/{project.id}',
            )

        elif action == 'withdraw':
            if assignment.volunteer.user != request.user and request.user.role != 'admin':
                return Response({'error': 'Not allowed.'}, status=status.HTTP_403_FORBIDDEN)
            assignment.status = 'withdrawn'
            assignment.save(update_fields=['status'])

        else:
            return Response({'error': 'Invalid action.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = VolunteerAssignmentSerializer(assignment)
        return Response(serializer.data)
    
# ── Hours ──────────────────────────────────────────────────────────────────

class HoursListCreateView(APIView):
    """
    GET  — list hours (admin sees all, volunteer sees own)
    POST — volunteer logs their own hours, OR admin logs hours
           on behalf of a specific volunteer by passing 'volunteer' (pk)
           in the request body.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role == 'admin':
            hours = VolunteerHours.objects.select_related(
                'volunteer__user', 'project'
            ).all()

            # Filter by status if provided
            status_filter = request.query_params.get('status')
            if status_filter:
                hours = hours.filter(status=status_filter)
        else:
            try:
                hours = request.user.volunteer_profile.hours_log.select_related('project')
            except VolunteerProfile.DoesNotExist:
                return Response([])

        serializer = VolunteerHoursSerializer(hours, many=True)
        return Response(serializer.data)

    def post(self, request):
        # Admins may log hours on behalf of any volunteer by passing 'volunteer' (pk).
        if request.user.role == 'admin' and request.data.get('volunteer'):
            profile = get_object_or_404(VolunteerProfile, pk=request.data.get('volunteer'))
        else:
            try:
                profile = request.user.volunteer_profile
            except VolunteerProfile.DoesNotExist:
                return Response(
                    {'error': 'You must have a volunteer profile to log hours.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

        serializer = VolunteerHoursSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(volunteer=profile)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class HoursActionView(APIView):
    """
    POST — admin approves or rejects logged hours.

    Fixes vs. previous version:
    - Only operates on entries currently 'pending'. Re-approving an already
      approved entry, or re-rejecting an already rejected one, is rejected
      with 400 rather than silently re-processed.
    - total_hours is recalculated on BOTH approve and reject, not just
      approve, so a volunteer's total never drifts out of sync with the
      actual set of currently-approved entries.
    """
    permission_classes = [IsAdminOnly]

    def post(self, request, pk, action):
        hours = get_object_or_404(VolunteerHours, pk=pk)

        if action not in ('approve', 'reject'):
            return Response({'error': 'Invalid action.'}, status=status.HTTP_400_BAD_REQUEST)

        if hours.status != 'pending':
            return Response(
                {'error': f"This entry is already '{hours.status}' and cannot be re-processed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        hours.status = 'approved' if action == 'approve' else 'rejected'
        if action == 'approve':
            hours.approved_by = request.user
        hours.save(update_fields=['status', 'approved_by'])

        # Recalculate total_hours regardless of which way the status moved,
        # so total_hours always reflects reality even after a reject.
        volunteer = hours.volunteer
        total = VolunteerHours.objects.filter(
            volunteer=volunteer, status='approved'
        ).aggregate(Sum('hours'))['hours__sum'] or 0
        volunteer.total_hours = total
        volunteer.save(update_fields=['total_hours'])

        serializer = VolunteerHoursSerializer(hours)
        return Response(serializer.data)

