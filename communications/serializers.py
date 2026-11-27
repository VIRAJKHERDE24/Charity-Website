# apps/communications/serializers.py

from rest_framework import serializers
from .models import EmailTemplate, EmailLog, SMSLog, Notification, BulkMessage


class EmailTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model  = EmailTemplate
        fields = [
            'id', 'name', 'template_type', 'subject',
            'body_html', 'is_active', 'created_at',
        ]
        read_only_fields = ['created_at']


class EmailLogSerializer(serializers.ModelSerializer):
    class Meta:
        model  = EmailLog
        fields = [
            'id', 'recipient_email', 'subject',
            'status', 'error_message', 'sent_at', 'created_at',
        ]
        read_only_fields = fields


class SMSLogSerializer(serializers.ModelSerializer):
    class Meta:
        model  = SMSLog
        fields = [
            'id', 'phone_number', 'message',
            'twilio_sid', 'status', 'error_message',
            'sent_at', 'created_at',
        ]
        read_only_fields = fields


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Notification
        fields = [
            'id', 'notification_type', 'title',
            'message', 'is_read', 'action_url', 'created_at',
        ]
        read_only_fields = ['created_at']


class BulkMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model  = BulkMessage
        fields = [
            'id', 'title', 'channel', 'target_group',
            'subject', 'message', 'status',
            'total_recipients', 'sent_count',
            'sent_at', 'created_at',
        ]
        read_only_fields = [
            'status', 'total_recipients',
            'sent_count', 'sent_at', 'created_at',
        ]

    def validate(self, data):
        if data.get('channel') == 'email' and not data.get('subject'):
            raise serializers.ValidationError({'subject': 'Subject is required for email.'})
        return data