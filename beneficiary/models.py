import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _
from django.core.validators import RegexValidator
from core.models import SoftDeleteModel, BaseModel
from django.conf import settings



phone_validator = RegexValidator(
    regex=r'^\+?1?\d{9,15}$',
    message="Phone number must be in format: '+999999999'. Up to 15 digits allowed."
)


class Beneficiary(SoftDeleteModel):
    class Status(models.TextChoices):
        ACTIVE = 'active', _('Active')
        INACTIVE = 'inactive', _('Inactive')
        GRADUATED = 'graduated', _('Graduated')
        ON_HOLD = 'on_hold', _('On Hold')

    class Gender(models.TextChoices):
        MALE = 'Male', _('Male')
        FEMALE = 'Female', _('Female')
        OTHER = 'Other', _('Other')

    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    gender = models.CharField(max_length=100, choices=Gender.choices, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    national_id = models.CharField(max_length=50, blank=True)

    contact_phone = models.CharField(max_length=20, blank=True, validators=[phone_validator])
    contact_email = models.EmailField(blank=True)
    address = models.TextField(blank=True)
    city = models.CharField(max_length=100, blank=True)
    state = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=100, blank=True)
    postal_code = models.CharField(max_length=20, blank=True)

    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    intake_date = models.DateField(null=True, blank=True)
    graduation_date = models.DateField(null=True, blank=True)

    profile_image = models.ImageField(upload_to='beneficiaries/photos/', blank=True, null=True)
    story = models.TextField(blank=True)
    needs = models.TextField(blank=True)
    notes = models.TextField(blank=True)

    projects = models.ManyToManyField(
        'projects.Project',
        blank=True,
        related_name='beneficiaries',
        through='BeneficiaryProject',
    )
    case_worker = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='assigned_beneficiaries',
        limit_choices_to={'role__in': ['admin', 'super_admin']},
    )

    class Meta:
        db_table = 'beneficiaries'
        ordering = ['-created_at']
        verbose_name = _('Beneficiary')
        verbose_name_plural = _('Beneficiaries')
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['country', 'city']),
            models.Index(fields=['case_worker']),
        ]

    def __str__(self):
        return self.full_name

    @property
    def full_name(self):
        return f'{self.first_name} {self.last_name}'.strip()

    @property
    def age(self):
        if not self.date_of_birth:
            return None
        from datetime import date
        today = date.today()
        dob = self.date_of_birth
        return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))

    @property
    def active_projects(self):
        return self.projects.filter(status='active')


class BeneficiaryProject(BaseModel):
    class Outcome(models.TextChoices):
        ONGOING = 'ongoing', _('Ongoing')
        COMPLETED = 'completed', _('Completed')
        DROPPED_OUT = 'dropped_out', _('Dropped Out')
        TRANSFERRED = 'transferred', _('Transferred')

    beneficiary = models.ForeignKey(Beneficiary, on_delete=models.CASCADE, related_name='project_memberships')
    project = models.ForeignKey('projects.Project', on_delete=models.CASCADE, related_name='beneficiary_memberships')
    enrolled_at = models.DateField(auto_now_add=True)
    exited_at = models.DateField(null=True, blank=True)
    outcome = models.CharField(max_length=20, choices=Outcome.choices, default=Outcome.ONGOING)
    outcome_notes = models.TextField(blank=True)

    class Meta:
        db_table = 'beneficiary_projects'
        unique_together = [['beneficiary', 'project']]
        ordering = ['-enrolled_at']

    def __str__(self):
        return f'{self.beneficiary} → {self.project}'


class BeneficiaryDocument(BaseModel):
    class DocType(models.TextChoices):
        ID = 'id', _('Identification')
        MEDICAL = 'medical', _('Medical Record')
        CONSENT = 'consent', _('Consent Form')
        ASSESSMENT = 'assessment', _('Needs Assessment')
        OTHER = 'other', _('Other')

    beneficiary = models.ForeignKey(Beneficiary, on_delete=models.CASCADE, related_name='documents')
    doc_type = models.CharField(max_length=20, choices=DocType.choices, default=DocType.OTHER)
    title = models.CharField(max_length=200)
    file = models.FileField(upload_to='beneficiaries/documents/')
    description = models.TextField(blank=True)
    is_confidential = models.BooleanField(default=True)

    class Meta:
        db_table = 'beneficiary_documents'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.beneficiary} — {self.title}'


class BeneficiaryProgressUpdate(BaseModel):
    beneficiary = models.ForeignKey(Beneficiary, on_delete=models.CASCADE, related_name='progress_updates')
    project = models.ForeignKey(
        'projects.Project', on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='beneficiary_progress',
    )
    title = models.CharField(max_length=200)
    content = models.TextField()
    is_public = models.BooleanField(default=False)

    class Meta:
        db_table = 'beneficiary_progress_updates'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.beneficiary} — {self.title}'


class BeneficiaryNeed(BaseModel):
    class Category(models.TextChoices):
        FOOD = 'food', _('Food & Nutrition')
        SHELTER = 'shelter', _('Shelter')
        EDUCATION = 'education', _('Education')
        HEALTHCARE = 'healthcare', _('Healthcare')
        LIVELIHOOD = 'livelihood', _('Livelihood')
        PSYCHOSOCIAL = 'psychosocial', _('Psychosocial Support')
        OTHER = 'other', _('Other')

    class NeedStatus(models.TextChoices):
        IDENTIFIED = 'identified', _('Identified')
        IN_PROGRESS = 'in_progress', _('Being Addressed')
        FULFILLED = 'fulfilled', _('Fulfilled')
        UNRESOLVABLE = 'unresolvable', _('Cannot Be Resolved')

    beneficiary = models.ForeignKey(Beneficiary, on_delete=models.CASCADE, related_name='structured_needs')
    category = models.CharField(max_length=20, choices=Category.choices)
    description = models.TextField()
    status = models.CharField(max_length=20, choices=NeedStatus.choices, default=NeedStatus.IDENTIFIED)
    estimated_cost = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    fulfilled_at = models.DateTimeField(null=True, blank=True)
    fulfilled_by_project = models.ForeignKey(
        'projects.Project', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='fulfilled_needs'
    )

    class Meta:
        db_table = 'beneficiary_needs'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.beneficiary} — {self.get_category_display()} [{self.status}]'
