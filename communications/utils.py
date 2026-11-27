# apps/communications/utils.py

from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from django.utils import timezone


def send_email(recipient_email, subject, body_html):
    """Send email and log the result"""
    from .models import EmailLog

    log = EmailLog.objects.create(
        recipient_email=recipient_email,
        subject=subject,
        body_html=body_html,
        status='pending',
    )

    try:
        msg = EmailMultiAlternatives(
            subject=subject,
            body='Please view this email in an HTML-capable client.',
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[recipient_email],
        )
        msg.attach_alternative(body_html, 'text/html')
        msg.send()

        log.status  = 'sent'
        log.sent_at = timezone.now()
        log.save(update_fields=['status', 'sent_at'])
        return True

    except Exception as e:
        log.status        = 'failed'
        log.error_message = str(e)
        log.save(update_fields=['status', 'error_message'])
        return False


def send_sms(phone_number, message):
    """Send SMS via Twilio and log the result"""
    from twilio.rest import Client
    from .models import SMSLog

    log = SMSLog.objects.create(
        phone_number=phone_number,
        message=message,
        status='pending',
    )

    try:
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        msg    = client.messages.create(
            body=message,
            from_=settings.TWILIO_PHONE_NUMBER,
            to=phone_number,
        )
        log.twilio_sid = msg.sid
        log.status     = 'sent'
        log.sent_at    = timezone.now()
        log.save(update_fields=['twilio_sid', 'status', 'sent_at'])
        return True

    except Exception as e:
        log.status        = 'failed'
        log.error_message = str(e)
        log.save(update_fields=['status', 'error_message'])
        return False


def create_notification(recipient, notification_type, title, message, action_url=''):
    """Create an in-app notification"""
    from .models import Notification
    return Notification.objects.create(
        recipient=recipient,
        notification_type=notification_type,
        title=title,
        message=message,
        action_url=action_url,
    )