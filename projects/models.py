
from django.db import models
from django.conf import settings


class Project(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('active', 'Active'),
        ('completed', 'Completed'),
        ('paused', 'Paused'),
    ]

    title            = models.CharField(max_length=255)
    slug             = models.SlugField(max_length=255, unique=True)
    description      = models.TextField(blank=True)
    short_description= models.CharField(max_length=500, blank=True)
    status           = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    goal_amount      = models.DecimalField(max_digits=12, decimal_places=2)
    raised_amount    = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    start_date       = models.DateField()
    end_date         = models.DateField(null=True, blank=True)

    # Relationships
    created_by       = models.ForeignKey(
                           settings.AUTH_USER_MODEL,
                           on_delete=models.SET_NULL,
                           null=True,
                           related_name='created_projects'
                       )

    cover_image      = models.ImageField(upload_to='projects/covers/', blank=True, null=True)
    is_featured      = models.BooleanField(default=False)
    created_at       = models.DateTimeField(auto_now_add=True)
    updated_at       = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        db_table = 'projects'

    def __str__(self):
        return self.title

    @property
    def progress_percentage(self):
        if not self.goal_amount or self.goal_amount == 0:
            return 0
        return round(float(self.raised_amount) / float(self.goal_amount) * 100, 2)

    @property
    def is_goal_reached(self):
        return float(self.raised_amount) >= float(self.goal_amount)


class ProjectUpdate(models.Model):
    project    = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='updates')
    title      = models.CharField(max_length=255)
    content    = models.TextField()
    posted_by  = models.ForeignKey(
                     settings.AUTH_USER_MODEL,
                     on_delete=models.SET_NULL,
                     null=True,
                     related_name='project_updates'
                 )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        db_table = 'project_updates'

    def __str__(self):
        return f"{self.project.title} — {self.title}"


class ProjectMedia(models.Model):
    MEDIA_TYPE_CHOICES = [
        ('image', 'Image'),
        ('video', 'Video'),
    ]

    project    = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='media')
    media_type = models.CharField(max_length=10, choices=MEDIA_TYPE_CHOICES)
    file       = models.FileField(upload_to='projects/media/', blank=True, null=True)
    video_url  = models.URLField(blank=True)        # for YouTube/Vimeo embeds
    caption    = models.CharField(max_length=255, blank=True)
    order      = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order']
        db_table = 'project_media'

    def __str__(self):
        return f"{self.project.title} — {self.media_type} #{self.order}"
    

class ProjectLocation(models.Model):
    project = models.OneToOneField(Project, on_delete=models.CASCADE, related_name='location')
    address = models.CharField(max_length=500)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=100)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    class Meta:
        db_table = 'project_locations'

    def __str__(self):
        return f"{self.project.title} — {self.city}, {self.country}"