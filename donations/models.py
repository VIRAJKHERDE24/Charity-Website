from django.db import models
from django.conf import settings
from projects.models import Project
import uuid


class Donation(models.Model):

    STATUS_CHOICES = [
        ('pending',   'Pending'),
        ('completed', 'Completed'),
        ('failed',    'Failed'),
        ('refunded',  'Refunded'),
    ]

    TYPE_CHOICES = [
        ('one_time',  'One Time'),
        ('recurring', 'Recurring'),
        ('offline',   'Offline'),
    ]

    CURRENCY_CHOICES = [
        ('INR', 'INR'),
        ('USD', 'USD'),
        ('EUR', 'EUR'),
        ('GBP', 'GBP'),
    ]

    donor           = models.ForeignKey(
                          settings.AUTH_USER_MODEL,
                          on_delete=models.SET_NULL,
                          null=True, blank=True,
                          related_name='donations'
                      )
    project         = models.ForeignKey(
                          Project,
                          on_delete=models.SET_NULL,
                          null=True, blank=True,
                          related_name='donations'
                      )

    amount          = models.DecimalField(max_digits=12, decimal_places=2)
    currency        = models.CharField(max_length=10, choices=CURRENCY_CHOICES, default='INR')
    donation_type   = models.CharField(max_length=20, choices=TYPE_CHOICES, default='one_time')
    status          = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')

    is_anonymous    = models.BooleanField(default=False)
    donor_name      = models.CharField(max_length=200, blank=True)
    donor_email     = models.EmailField(blank=True)
    message         = models.TextField(blank=True)

    # Razorpay references (replaces Stripe fields)
    razorpay_order_id = models.CharField(max_length=255, unique=True, blank=True, null=True, default=None)
    razorpay_payment_id = models.CharField(max_length=255, unique=True, blank=True, null=True, default=None)
    razorpay_signature  = models.CharField(max_length=255, blank=True)

    # Offline donation fields
    offline_method    = models.CharField(max_length=100, blank=True)
    offline_reference = models.CharField(max_length=255, blank=True)
    received_by       = models.ForeignKey(
                            settings.AUTH_USER_MODEL,
                            on_delete=models.SET_NULL,
                            null=True, blank=True,
                            related_name='received_donations'
                        )

    receipt_number  = models.CharField(max_length=100, unique=True, blank=True)
    receipt_sent    = models.BooleanField(default=False)
    receipt_sent_at = models.DateTimeField(null=True, blank=True)

    donated_at      = models.DateTimeField(auto_now_add=True)
    updated_at      = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-donated_at']
        db_table = 'donations'

    def __str__(self):
        donor = self.donor.full_name if self.donor else self.donor_name or 'Anonymous'
        return f"{donor} — {self.currency.upper()} {self.amount} ({self.status})"

    def save(self, *args, **kwargs):
        if not self.receipt_number:
            self.receipt_number = f"RCP-{uuid.uuid4().hex[:10].upper()}"
        super().save(*args, **kwargs)

    @property
    def donor_display_name(self):
        if self.is_anonymous:
            return 'Anonymous'
        if self.donor:
            return self.donor.full_name
        return self.donor_name or 'Anonymous'

    @property
    def amount_in_paise(self):
        """Razorpay works in paise (smallest INR unit)"""
        return int(self.amount * 100)


class RecurringDonation(models.Model):
    """
    Razorpay doesn't have built-in subscriptions like Stripe.
    We track recurring intent here and create new donations each cycle manually
    or via Razorpay subscriptions if enabled on your account.
    """

    INTERVAL_CHOICES = [
        ('monthly',   'Monthly'),
        ('quarterly', 'Quarterly'),
        ('yearly',    'Yearly'),
    ]

    STATUS_CHOICES = [
        ('active',    'Active'),
        ('paused',    'Paused'),
        ('cancelled', 'Cancelled'),
    ]

    donor    = models.ForeignKey(
                   settings.AUTH_USER_MODEL,
                   on_delete=models.CASCADE,
                   related_name='recurring_donations'
               )
    project  = models.ForeignKey(
                   Project,
                   on_delete=models.SET_NULL,
                   null=True, blank=True,
                   related_name='recurring_donations'
               )
    amount   = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=10, default='INR')
    interval = models.CharField(max_length=20, choices=INTERVAL_CHOICES, default='monthly')
    status   = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')

    # Razorpay subscription reference
    razorpay_subscription_id = models.CharField(max_length=255, blank=True, unique=True)

    next_billing_date = models.DateField(null=True, blank=True)
    started_at        = models.DateTimeField(auto_now_add=True)
    cancelled_at      = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-started_at']
        db_table = 'recurring_donations'

    def __str__(self):
        return f"{self.donor.full_name} — {self.currency.upper()} {self.amount}/{self.interval}"


class Payment(models.Model):

    STATUS_CHOICES = [
        ('pending',   'Pending'),
        ('succeeded', 'Succeeded'),
        ('failed',    'Failed'),
        ('refunded',  'Refunded'),
    ]

    donation              = models.OneToOneField(
                                Donation,
                                on_delete=models.CASCADE,
                                related_name='payment'
                            )
    razorpay_payment_id = models.CharField(max_length=255, unique=True, blank=True, null=True, default=None)
    razorpay_order_id   = models.CharField(max_length=200,default="")
    razorpay_signature  = models.CharField(max_length=500, blank=True)
    amount                = models.DecimalField(max_digits=12, decimal_places=2)
    currency              = models.CharField(max_length=10)
    status                = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')

    razorpay_response     = models.JSONField(default=dict, blank=True)

    failure_code          = models.CharField(max_length=100, blank=True)
    failure_message       = models.TextField(blank=True)

    paid_at               = models.DateTimeField(null=True, blank=True)
    created_at            = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'payments'
        ordering = ['-created_at']

    def __str__(self):
        return f"Payment {self.razorpay_payment_id} — {self.status}"