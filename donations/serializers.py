# apps/donations/serializers.py

from rest_framework import serializers
from .models import Donation, Payment


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Payment
        fields = [
            'id',
            'razorpay_order_id',   
            'razorpay_payment_id',
            'amount', 'currency', 'status',
            'failure_message',      
            'paid_at', 'created_at',
        ]
        read_only_fields = fields


class DonationSerializer(serializers.ModelSerializer):
    payment            = PaymentSerializer(read_only=True)
    donor_display_name = serializers.ReadOnlyField()
    project_title      = serializers.SerializerMethodField()

    class Meta:
        model  = Donation
        fields = [
            'id', 'donor', 'donor_display_name',
            'donor_name', 'donor_email',
            'project', 'project_title',
            'amount', 'currency', 'donation_type', 'status',
            'is_anonymous', 'message',
            'receipt_number', 'receipt_sent',
            'donated_at', 'payment',
        ]
        read_only_fields = [
            'donor', 'status', 'receipt_number',
            'receipt_sent', 'donated_at',
        ]

    def get_project_title(self, obj):
        return obj.project.title if obj.project else None

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('Amount must be greater than zero.')
        return value


class InitiateDonationSerializer(serializers.Serializer):
    """Used to create a Razorpay order"""
    amount       = serializers.DecimalField(max_digits=12, decimal_places=2)
    currency     = serializers.ChoiceField(choices=['INR', 'USD', 'EUR'], default='INR')
    project_id   = serializers.IntegerField(required=False, allow_null=True)
    is_anonymous = serializers.BooleanField(default=False)
    message      = serializers.CharField(required=False, allow_blank=True)

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('Amount must be greater than zero.')
        return value


class VerifyPaymentSerializer(serializers.Serializer):
    """Used to verify Razorpay payment signature"""
    razorpay_order_id   = serializers.CharField()
    razorpay_payment_id = serializers.CharField()
    razorpay_signature  = serializers.CharField()
    donation_id         = serializers.IntegerField()


class OfflineDonationSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Donation
        fields = [
            'donor', 'donor_name', 'donor_email',
            'project', 'amount', 'currency',
            'is_anonymous', 'message',
            'offline_method',
            'offline_reference',
            'received_by',
        ]

    def validate(self, data):
        if not data.get('donor') and not data.get('donor_name'):
            raise serializers.ValidationError(
                'Provide either a registered donor or donor_name.'
            )
        return data