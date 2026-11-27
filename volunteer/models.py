# apps/volunteers/models.py

from django.db import models
from django.conf import settings
from projects.models import Project


class VolunteerProfile(models.Model):

    STATUS_CHOICES = [
        ('pending',  'Pending'),
        ('active',   'Active'),
        ('inactive', 'Inactive'),
    ]

    user          = models.OneToOneField(
                        settings.AUTH_USER_MODEL,
                        on_delete=models.CASCADE,
                        related_name='volunteer_profile'
                    )
    bio           = models.TextField(blank=True)
    skills        = models.CharField(max_length=500, blank=True)
    availability  = models.CharField(max_length=300, blank=True)
    city          = models.CharField(max_length=100, blank=True)
    country       = models.CharField(max_length=100, blank=True)
    status        = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    total_hours   = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    created_at    = models.DateTimeField(auto_now_add=True)
    updated_at    = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'volunteer_profiles'

    def __str__(self):
        return f"{self.user.full_name} — {self.status}"


class VolunteerAssignment(models.Model):

    STATUS_CHOICES = [
        ('pending',   'Pending'),
        ('active',    'Active'),
        ('completed', 'Completed'),
        ('withdrawn', 'Withdrawn'),
    ]

    volunteer  = models.ForeignKey(VolunteerProfile, on_delete=models.CASCADE, related_name='assignments')
    project    = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='volunteers')
    role       = models.CharField(max_length=100, blank=True)
    status     = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    joined_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table        = 'volunteer_assignments'
        unique_together = ('volunteer', 'project')

    def __str__(self):
        return f"{self.volunteer.user.full_name} → {self.project.title}"


class VolunteerHours(models.Model):

    STATUS_CHOICES = [
        ('pending',  'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    volunteer   = models.ForeignKey(VolunteerProfile, on_delete=models.CASCADE, related_name='hours_log')
    project     = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='volunteer_hours')
    date        = models.DateField()
    hours       = models.DecimalField(max_digits=5, decimal_places=2)
    description = models.TextField(blank=True)
    status      = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    approved_by = models.ForeignKey(
                      settings.AUTH_USER_MODEL,
                      on_delete=models.SET_NULL,
                      null=True, blank=True,
                      related_name='approved_hours'
                  )
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'volunteer_hours'
        ordering = ['-date']

    def __str__(self):
        return f"{self.volunteer.user.full_name} — {self.hours}hrs"