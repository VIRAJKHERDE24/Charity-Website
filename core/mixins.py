from django.utils import timezone
import logging

logger = logging.getLogger(__name__)


class AuditMixin:
    """
    Logs who created/updated/deleted and when.
    Attach to any ViewSet.
    """
    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user)

    def perform_destroy(self, instance):
        logger.info(
            f"{instance.__class__.__name__} {instance.pk} "
            f"deleted by {self.request.user.email}"
        )
        instance.delete()


class SoftDeleteMixin:
    """
    Overrides destroy() to call model's soft delete
    instead of actually removing the record.
    """
    def destroy(self, request, *args, **kwargs):
        from rest_framework.response import Response
        from rest_framework import status

        instance = self.get_object()
        instance.delete()  # calls SoftDeleteModel.delete()
        return Response(
            {"detail": "Deleted successfully."},
            status=status.HTTP_204_NO_CONTENT
        )