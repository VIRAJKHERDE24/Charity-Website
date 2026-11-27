# apps/communications/admin.py
from django.contrib import admin
from .models import EmailTemplate, EmailLog, SMSLog, Notification, BulkMessage

@admin.register(EmailTemplate)
class EmailTemplateAdmin(admin.ModelAdmin):
    list_display = ['name', 'template_type', 'is_active', 'created_at']

@admin.register(EmailLog)
class EmailLogAdmin(admin.ModelAdmin):
    list_display = ['recipient_email', 'subject', 'status', 'sent_at']
    list_filter  = ['status']

@admin.register(SMSLog)
class SMSLogAdmin(admin.ModelAdmin):
    list_display = ['phone_number', 'status', 'sent_at']
    list_filter  = ['status']

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ['recipient', 'notification_type', 'title', 'is_read', 'created_at']
    list_filter  = ['is_read', 'notification_type']

@admin.register(BulkMessage)
class BulkMessageAdmin(admin.ModelAdmin):
    list_display = ['title', 'channel', 'target_group', 'status', 'sent_count', 'sent_at']