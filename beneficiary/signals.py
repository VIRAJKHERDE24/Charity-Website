from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Beneficiary, BeneficiaryProgressUpdate
import logging

logger = logging.getLogger(__name__)


@receiver(post_save, sender=Beneficiary)
def log_status_change(sender, instance, created, **kwargs):
    if not created and instance.status == 'graduated':
        logger.info(f'Beneficiary {instance.full_name} ({instance.id}) marked as graduated.')
        # from apps.communications.tasks import send_beneficiary_graduated_notification
        # if instance.case_worker:
        #     send_beneficiary_graduated_notification.delay(
        #         str(instance.id), str(instance.case_worker.id)
        #     )


@receiver(post_save, sender=BeneficiaryProgressUpdate)
def notify_on_public_update(sender, instance, created, **kwargs):
    if created and instance.is_public and instance.project:
        # from apps.communications.tasks import notify_project_subscribers
        # notify_project_subscribers.delay
        (
            str(instance.project.id),
            f'Beneficiary Update: {instance.title}'
        )