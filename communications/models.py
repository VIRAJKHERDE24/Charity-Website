# apps/communications/models.py

from django.db import models
from django.conf import settings


class EmailTemplate(models.Model):

    TEMPLATE_TYPE_CHOICES = [
        ('donation_receipt',   'Donation Receipt'),
        ('volunteer_approved', 'Volunteer Approved'),
        ('volunteer_assigned', 'Volunteer Assigned'),
        ('project_update',     'Project Update'),
        ('welcome',            'Welcome Email'),
        ('custom',             'Custom'),
    ]

    name          = models.CharField(max_length=255, unique=True)
    template_type = models.CharField(max_length=50, choices=TEMPLATE_TYPE_CHOICES, default='custom')
    subject       = models.CharField(max_length=500)
    body_html     = models.TextField()
    is_active     = models.BooleanField(default=True)
    created_by    = models.ForeignKey(
                        settings.AUTH_USER_MODEL,
                        on_delete=models.SET_NULL,
                        null=True,
                        related_name='created_templates'
                    )
    created_at    = models.DateTimeField(auto_now_add=True)
    updated_at    = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'email_templates'

    def __str__(self):
        return self.name


class EmailLog(models.Model):

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('sent',    'Sent'),
        ('failed',  'Failed'),
    ]

    recipient_email = models.EmailField()
    subject         = models.CharField(max_length=500)
    body_html       = models.TextField()
    status          = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    error_message   = models.TextField(blank=True)
    sent_at         = models.DateTimeField(null=True, blank=True)
    created_at      = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'email_logs'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.recipient_email} — {self.status}"


class SMSLog(models.Model):

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('sent',    'Sent'),
        ('failed',  'Failed'),
    ]

    phone_number  = models.CharField(max_length=20)
    message       = models.TextField()
    twilio_sid    = models.CharField(max_length=255, blank=True)
    status        = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    error_message = models.TextField(blank=True)
    sent_at       = models.DateTimeField(null=True, blank=True)
    created_at    = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sms_logs'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.phone_number} — {self.status}"


class Notification(models.Model):

    TYPE_CHOICES = [
        ('donation_received',  'Donation Received'),
        ('volunteer_approved', 'Volunteer Approved'),
        ('volunteer_assigned', 'Volunteer Assigned'),
        ('project_update',     'Project Update'),
        ('hours_approved',     'Hours Approved'),
        ('hours_rejected',     'Hours Rejected'),
        ('general',            'General'),
    ]

    recipient         = models.ForeignKey(
                            settings.AUTH_USER_MODEL,
                            on_delete=models.CASCADE,
                            related_name='notifications'
                        )
    notification_type = models.CharField(max_length=30, choices=TYPE_CHOICES, default='general')
    title             = models.CharField(max_length=255)
    message           = models.TextField()
    is_read           = models.BooleanField(default=False)
    action_url        = models.CharField(max_length=500, blank=True)
    created_at        = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'notifications'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.recipient.email} — {self.title}"


class BulkMessage(models.Model):

    CHANNEL_CHOICES = [
        ('email', 'Email'),
        ('sms',   'SMS'),
    ]

    TARGET_CHOICES = [
        ('all_donors',     'All Donors'),
        ('all_volunteers', 'All Volunteers'),
        ('all_users',      'All Users'),
    ]

    STATUS_CHOICES = [
        ('draft',   'Draft'),
        ('sent',    'Sent'),
        ('failed',  'Failed'),
    ]

    title             = models.CharField(max_length=255)
    channel           = models.CharField(max_length=10, choices=CHANNEL_CHOICES, default='email')
    target_group      = models.CharField(max_length=30, choices=TARGET_CHOICES, default='all_users')
    subject           = models.CharField(max_length=500, blank=True)
    message           = models.TextField()
    status            = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    total_recipients  = models.PositiveIntegerField(default=0)
    sent_count        = models.PositiveIntegerField(default=0)
    created_by        = models.ForeignKey(
                            settings.AUTH_USER_MODEL,
                            on_delete=models.SET_NULL,
                            null=True,
                            related_name='bulk_messages'
                        )
    sent_at           = models.DateTimeField(null=True, blank=True)
    created_at        = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'bulk_messages'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} ({self.channel}) — {self.status}"