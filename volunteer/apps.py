from django.apps import AppConfig


class VolunteersConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'volunteer'
    label = 'volunteer'

    def ready(self):
        import volunteer  # noqa



