# communications/views.py

from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from .models import EmailTemplate, EmailLog, SMSLog, Notification, BulkMessage
from .serializers import (
    EmailTemplateSerializer, EmailLogSerializer, SMSLogSerializer,
    NotificationSerializer, BulkMessageSerializer,
)
from .utils import send_email, send_sms, create_notification
from core.permissions import IsAdminOnly

User = get_user_model()


# ── Email Templates ────────────────────────────────────────────────────────

class EmailTemplateListCreateView(APIView):
    """GET list / POST create"""
    permission_classes = [IsAdminOnly]

    def get(self, request):
        templates  = EmailTemplate.objects.all()
        serializer = EmailTemplateSerializer(templates, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = EmailTemplateSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(created_by=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class EmailTemplateDetailView(APIView):
    """GET / PATCH / DELETE a single template"""
    permission_classes = [IsAdminOnly]

    def get(self, request, pk):
        template   = get_object_or_404(EmailTemplate, pk=pk)
        serializer = EmailTemplateSerializer(template)
        return Response(serializer.data)

    def patch(self, request, pk):
        template   = get_object_or_404(EmailTemplate, pk=pk)
        serializer = EmailTemplateSerializer(template, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        template = get_object_or_404(EmailTemplate, pk=pk)
        template.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ── Logs ───────────────────────────────────────────────────────────────────

class EmailLogListView(APIView):
    """GET — admin views all sent email logs"""
    permission_classes = [IsAdminOnly]

    def get(self, request):
        logs = EmailLog.objects.all()
        status_filter = request.query_params.get('status')
        if status_filter:
            logs = logs.filter(status=status_filter)
        serializer = EmailLogSerializer(logs, many=True)
        return Response(serializer.data)


class SMSLogListView(APIView):
    """GET — admin views all sent SMS logs"""
    permission_classes = [IsAdminOnly]

    def get(self, request):
        logs = SMSLog.objects.all()
        status_filter = request.query_params.get('status')
        if status_filter:
            logs = logs.filter(status=status_filter)
        serializer = SMSLogSerializer(logs, many=True)
        return Response(serializer.data)


# ── Notifications ──────────────────────────────────────────────────────────

class NotificationListView(APIView):
    """GET — logged in user's own notifications"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        notifications = Notification.objects.filter(recipient=request.user)
        serializer    = NotificationSerializer(notifications, many=True)
        return Response(serializer.data)


class NotificationUnreadCountView(APIView):
    """GET — returns unread count for badge"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        count = Notification.objects.filter(
            recipient=request.user, is_read=False
        ).count()
        return Response({'unread_count': count})


class NotificationMarkReadView(APIView):
    """POST — mark a single notification as read"""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        notification = get_object_or_404(
            Notification, pk=pk, recipient=request.user
        )
        notification.is_read = True
        notification.save(update_fields=['is_read'])
        return Response({'message': 'Marked as read.'})


class NotificationMarkAllReadView(APIView):
    """POST — mark all notifications as read"""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        updated = Notification.objects.filter(
            recipient=request.user, is_read=False
        ).update(is_read=True)
        return Response({'message': f'{updated} notifications marked as read.'})


# ── Bulk Messages ──────────────────────────────────────────────────────────

class BulkMessageListCreateView(APIView):
    """GET list / POST create a bulk message draft"""
    permission_classes = [IsAdminOnly]

    def get(self, request):
        messages   = BulkMessage.objects.select_related('created_by').all()
        serializer = BulkMessageSerializer(messages, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = BulkMessageSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(created_by=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class BulkMessageSendView(APIView):
    """
    POST — send the bulk message immediately.
    Resolves target group, sends email or SMS to each user.
    """
    permission_classes = [IsAdminOnly]

    def post(self, request, pk):
        bulk = get_object_or_404(BulkMessage, pk=pk)

        if bulk.status == 'sent':
            return Response(
                {'error': 'This message has already been sent.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Resolve recipients by target group
        if bulk.target_group == 'all_users':
            users = User.objects.filter(is_active=True)
        elif bulk.target_group == 'all_donors':
            users = User.objects.filter(role='donor', is_active=True)
        elif bulk.target_group == 'all_volunteers':
            users = User.objects.filter(role='volunteer', is_active=True)
        else:
            users = User.objects.none()

        sent  = 0
        total = users.count()

        for user in users:
            try:
                if bulk.channel == 'email' and user.email:
                    send_email(
                        recipient_email=user.email,
                        subject=bulk.subject,
                        body_html=bulk.message,
                    )
                    sent += 1
                elif bulk.channel == 'sms' and hasattr(user, 'phone') and user.phone:
                    send_sms(
                        phone_number=user.phone,
                        message=bulk.message,
                    )
                    sent += 1
            except Exception:
                pass

        bulk.status           = 'sent'
        bulk.total_recipients = total
        bulk.sent_count       = sent
        bulk.sent_at          = timezone.now()
        bulk.save(update_fields=['status', 'total_recipients', 'sent_count', 'sent_at'])

        return Response({
            'message':    f'Sent to {sent}/{total} recipients.',
            'sent_count': sent,
            'total':      total,
        })


# ══════════════════════════════════════════════════════════════════════════
# EVENT-SPECIFIC NOTIFICATION ENDPOINTS
# These are called after a specific event happens in the system.
# Frontend or other views call these to trigger the right comms.
# ══════════════════════════════════════════════════════════════════════════

class SendDonationConfirmationView(APIView):
    """
    POST /api/v1/communications/send/donation-confirmation/
    Send email + SMS + in-app notification to donor after successful donation.

    Body: { "donation_id": 1 }
    """
    permission_classes = [IsAdminOnly]

    def post(self, request):
        donation_id = request.data.get('donation_id')
        if not donation_id:
            return Response(
                {'error': 'donation_id is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        from donations.models import Donation
        donation = get_object_or_404(Donation, id=donation_id)

        if donation.status != 'completed':
            return Response(
                {'error': 'Donation is not completed yet.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        results = {}

        # ── Email ──────────────────────────────────────────────────────────
        recipient_email = (
            donation.donor.email if donation.donor else donation.donor_email
        )
        if recipient_email:
            subject   = f'Thank you for your donation — {donation.receipt_number}'
            body_html = f"""
            <h2>Donation Confirmed!</h2>
            <p>Dear {donation.donor_display_name},</p>
            <p>We have received your donation of
            <strong>{donation.currency} {donation.amount}</strong>.</p>
            <p><strong>Receipt No:</strong> {donation.receipt_number}</p>
            <p><strong>Project:</strong>
            {donation.project.title if donation.project else 'General Fund'}</p>
            <p><strong>Date:</strong> {donation.donated_at.strftime('%d %B %Y')}</p>
            <p>Thank you for your generosity!</p>
            """
            results['email'] = send_email(recipient_email, subject, body_html)

        # ── SMS ────────────────────────────────────────────────────────────
        if donation.donor and hasattr(donation.donor, 'phone') and donation.donor.phone:
            sms_message = (
                f"Thank you for your donation of {donation.currency} {donation.amount} "
                f"to CharityConnect! Receipt: {donation.receipt_number}"
            )
            results['sms'] = send_sms(donation.donor.phone, sms_message)

        # ── In-app notification ────────────────────────────────────────────
        if donation.donor:
            create_notification(
                recipient=donation.donor,
                notification_type='donation_received',
                title='Donation Confirmed',
                message=(
                    f'Your donation of {donation.currency} {donation.amount} '
                    f'has been received. Receipt: {donation.receipt_number}'
                ),
                action_url=f'/donations/{donation.id}',
            )
            results['in_app'] = True

        return Response({
            'message': 'Donation confirmation sent.',
            'results': results,
        })


class SendProjectUpdateNotificationView(APIView):
    """
    POST /api/v1/communications/send/project-update/
    Notify all donors of a project when an update is posted.

    Body: { "project_update_id": 1 }
    """
    permission_classes = [IsAdminOnly]

    def post(self, request):
        update_id = request.data.get('project_update_id')
        if not update_id:
            return Response(
                {'error': 'project_update_id is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        from projects.models import ProjectUpdate
        from donations.models import Donation

        update  = get_object_or_404(ProjectUpdate, id=update_id)
        project = update.project

        # Get all unique donors who donated to this project
        donors = User.objects.filter(
            donations__project=project,
            donations__status='completed',
            is_active=True,
        ).distinct()

        email_count = 0
        notif_count = 0

        for donor in donors:
            # Email
            if donor.email:
                body_html = f"""
                <h2>Update on {project.title}</h2>
                <h3>{update.title}</h3>
                <p>{update.content}</p>
                <p>Thank you for your continued support!</p>
                """
                send_email(
                    recipient_email=donor.email,
                    subject=f'Project Update: {project.title}',
                    body_html=body_html,
                )
                email_count += 1

            # In-app notification
            create_notification(
                recipient=donor,
                notification_type='project_update',
                title=f'Update: {project.title}',
                message=update.title,
                action_url=f'/projects/{project.id}',
            )
            notif_count += 1

        return Response({
            'message':       f'Project update notifications sent.',
            'emails_sent':   email_count,
            'in_app_sent':   notif_count,
            'project':       project.title,
            'update_title':  update.title,
        })


class SendVolunteerApprovedNotificationView(APIView):
    """
    POST /api/v1/communications/send/volunteer-approved/
    Notify a volunteer their profile has been approved.

    Body: { "volunteer_id": 1 }
    """
    permission_classes = [IsAdminOnly]

    def post(self, request):
        volunteer_id = request.data.get('volunteer_id')
        if not volunteer_id:
            return Response(
                {'error': 'volunteer_id is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        from volunteer.models import VolunteerProfile
        volunteer = get_object_or_404(VolunteerProfile, id=volunteer_id)
        user      = volunteer.user

        results = {}

        # ── Email ──────────────────────────────────────────────────────────
        if user.email:
            body_html = f"""
            <h2>You're approved as a volunteer!</h2>
            <p>Dear {user.get_full_name()},</p>
            <p>Your volunteer application has been approved.
            You can now be assigned to projects.</p>
            <p>Log in to view available projects.</p>
            """
            results['email'] = send_email(
                recipient_email=user.email,
                subject='Your Volunteer Application is Approved!',
                body_html=body_html,
            )

        # ── SMS ────────────────────────────────────────────────────────────
        if hasattr(user, 'phone') and user.phone:
            results['sms'] = send_sms(
                phone_number=user.phone,
                message=(
                    f"Hi {user.first_name}, your CharityConnect volunteer "
                    f"application has been approved! Log in to get started."
                ),
            )

        # ── In-app ─────────────────────────────────────────────────────────
        create_notification(
            recipient=user,
            notification_type='volunteer_approved',
            title='Volunteer Application Approved',
            message='Your application has been approved. You can now be assigned to projects.',
            action_url='/volunteer/profile',
        )
        results['in_app'] = True

        return Response({
            'message': f'Volunteer approval notification sent to {user.get_full_name()}.',
            'results': results,
        })


class SendVolunteerAssignedNotificationView(APIView):
    """
    POST /api/v1/communications/send/volunteer-assigned/
    Notify a volunteer they have been assigned to a project.

    Body: { "assignment_id": 1 }
    """
    permission_classes = [IsAdminOnly]

    def post(self, request):
        assignment_id = request.data.get('assignment_id')
        if not assignment_id:
            return Response(
                {'error': 'assignment_id is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        from volunteer.models import VolunteerAssignment
        assignment = get_object_or_404(VolunteerAssignment, id=assignment_id)
        user       = assignment.volunteer.user
        project    = assignment.project

        results = {}

        # ── Email ──────────────────────────────────────────────────────────
        if user.email:
            body_html = f"""
            <h2>New Project Assignment</h2>
            <p>Dear {user.get_full_name()},</p>
            <p>You have been assigned to
            <strong>{project.title}</strong>
            as <strong>{assignment.role or 'Volunteer'}</strong>.</p>
            <p>Project Location: {project.city}, {project.country}</p>
            <p>Log in to view project details.</p>
            """
            results['email'] = send_email(
                recipient_email=user.email,
                subject=f'You have been assigned to {project.title}',
                body_html=body_html,
            )

        # ── SMS ────────────────────────────────────────────────────────────
        if hasattr(user, 'phone') and user.phone:
            results['sms'] = send_sms(
                phone_number=user.phone,
                message=(
                    f"Hi {user.first_name}, you have been assigned to "
                    f"{project.title} on CharityConnect. Log in for details."
                ),
            )

        # ── In-app ─────────────────────────────────────────────────────────
        create_notification(
            recipient=user,
            notification_type='volunteer_assigned',
            title=f'Assigned to {project.title}',
            message=f'You have been assigned as {assignment.role or "Volunteer"}.',
            action_url=f'/projects/{project.id}',
        )
        results['in_app'] = True

        return Response({
            'message': f'Assignment notification sent to {user.get_full_name()}.',
            'results': results,
        })


class SendHoursApprovedNotificationView(APIView):
    """
    POST /api/v1/communications/send/hours-approved/
    Notify a volunteer their logged hours have been approved.

    Body: { "hours_id": 1 }
    """
    permission_classes = [IsAdminOnly]

    def post(self, request):
        hours_id = request.data.get('hours_id')
        if not hours_id:
            return Response(
                {'error': 'hours_id is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        from volunteer.models import VolunteerHours
        hours = get_object_or_404(VolunteerHours, id=hours_id)
        user  = hours.volunteer.user

        results = {}

        # ── Email ──────────────────────────────────────────────────────────
        if user.email:
            body_html = f"""
            <h2>Your Hours Have Been Approved</h2>
            <p>Dear {user.get_full_name()},</p>
            <p>Your <strong>{hours.hours} hours</strong> on
            <strong>{hours.date}</strong> for
            <strong>{hours.project.title}</strong> have been approved.</p>
            <p>Total approved hours: {hours.volunteer.total_hours}</p>
            """
            results['email'] = send_email(
                recipient_email=user.email,
                subject=f'Hours Approved — {hours.project.title}',
                body_html=body_html,
            )

        # ── In-app ─────────────────────────────────────────────────────────
        create_notification(
            recipient=user,
            notification_type='hours_approved',
            title='Volunteer Hours Approved',
            message=(
                f'{hours.hours} hours on {hours.date} '
                f'for {hours.project.title} have been approved.'
            ),
            action_url='/volunteer/hours',
        )
        results['in_app'] = True

        return Response({
            'message': f'Hours approved notification sent to {user.get_full_name()}.',
            'results': results,
        })


class SendCustomEmailView(APIView):
    """
    POST /api/v1/communications/send/custom-email/
    Admin sends a one-off custom email to any user.

    Body: {
        "recipient_email": "user@example.com",
        "subject": "Hello",
        "body_html": "<p>Message</p>"
    }
    """
    permission_classes = [IsAdminOnly]

    def post(self, request):
        recipient_email = request.data.get('recipient_email')
        subject         = request.data.get('subject')
        body_html       = request.data.get('body_html')

        if not all([recipient_email, subject, body_html]):
            return Response(
                {'error': 'recipient_email, subject and body_html are all required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        success = send_email(
            recipient_email=recipient_email,
            subject=subject,
            body_html=body_html,
        )

        if success:
            return Response({'message': f'Email sent to {recipient_email}.'})
        return Response(
            {'error': 'Email failed to send. Check email logs.'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


class SendCustomSMSView(APIView):
    """
    POST /api/v1/communications/send/custom-sms/
    Admin sends a one-off SMS to any phone number.

    Body: {
        "phone_number": "+911234567890",
        "message": "Hello from CharityConnect"
    }
    """
    permission_classes = [IsAdminOnly]

    def post(self, request):
        phone_number = request.data.get('phone_number')
        message      = request.data.get('message')

        if not all([phone_number, message]):
            return Response(
                {'error': 'phone_number and message are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        success = send_sms(phone_number=phone_number, message=message)

        if success:
            return Response({'message': f'SMS sent to {phone_number}.'})
        return Response(
            {'error': 'SMS failed to send. Check SMS logs.'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


class SendInAppNotificationView(APIView):
    """
    POST /api/v1/communications/send/in-app/
    Admin sends an in-app notification to a specific user.

    Body: {
        "user_id": 1,
        "title": "Important update",
        "message": "Please check your profile.",
        "notification_type": "general",
        "action_url": "/profile"
    }
    """
    permission_classes = [IsAdminOnly]

    def post(self, request):
        user_id           = request.data.get('user_id')
        title             = request.data.get('title')
        message           = request.data.get('message')
        notification_type = request.data.get('notification_type', 'general')
        action_url        = request.data.get('action_url', '')

        if not all([user_id, title, message]):
            return Response(
                {'error': 'user_id, title and message are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = get_object_or_404(User, id=user_id)

        notification = create_notification(
            recipient=user,
            notification_type=notification_type,
            title=title,
            message=message,
            action_url=action_url,
        )

        serializer = NotificationSerializer(notification)
        return Response({
            'message':      f'In-app notification sent to {user.email}.',
            'notification': serializer.data,
        }, status=status.HTTP_201_CREATED)