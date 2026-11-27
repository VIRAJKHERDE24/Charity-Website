# communications/urls.py

from django.urls import path
from . import views

urlpatterns = [

    # ── Templates ──────────────────────────────────────────────────────────
    path('email-templates/',
         views.EmailTemplateListCreateView.as_view()),
    path('email-templates/<int:pk>/',
         views.EmailTemplateDetailView.as_view()),

    # ── Logs ───────────────────────────────────────────────────────────────
    path('email-logs/',
         views.EmailLogListView.as_view()),
    path('sms-logs/',
         views.SMSLogListView.as_view()),

    # ── In-app Notifications ───────────────────────────────────────────────
    path('notifications/',
         views.NotificationListView.as_view()),
    path('notifications/unread/',
         views.NotificationUnreadCountView.as_view()),
    path('notifications/mark-all-read/',
         views.NotificationMarkAllReadView.as_view()),
    path('notifications/<int:pk>/read/',
         views.NotificationMarkReadView.as_view()),

    # ── Bulk Messages ──────────────────────────────────────────────────────
    path('bulk-messages/',
         views.BulkMessageListCreateView.as_view()),
    path('bulk-messages/<int:pk>/send/',
         views.BulkMessageSendView.as_view()),

    # ── Event-specific Send Endpoints ──────────────────────────────────────
    path('send/donation-confirmation/',
         views.SendDonationConfirmationView.as_view()),
    path('send/project-update/',
         views.SendProjectUpdateNotificationView.as_view()),
    path('send/volunteer-approved/',
         views.SendVolunteerApprovedNotificationView.as_view()),
    path('send/volunteer-assigned/',
         views.SendVolunteerAssignedNotificationView.as_view()),
    path('send/hours-approved/',
         views.SendHoursApprovedNotificationView.as_view()),
    path('send/custom-email/',
         views.SendCustomEmailView.as_view()),
    path('send/custom-sms/',
         views.SendCustomSMSView.as_view()),
    path('send/in-app/',
         views.SendInAppNotificationView.as_view()),
]