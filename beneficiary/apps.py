from django.apps import AppConfig


class BeneficiariesConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.beneficiaries'
    label = 'beneficiaries'

    def ready(self):
        import beneficiary.signals  # noqa

        from django.apps import AppConfig


class BeneficiariesConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'beneficiary'        # ← was 'apps.beneficiaries'
    label = 'beneficiary'

    def ready(self):
        import beneficiary.signals  # noqa   ← was apps.beneficiaries.signals