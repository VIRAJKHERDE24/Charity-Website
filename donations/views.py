# apps/donations/views.py

import razorpay
from django.conf import settings
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404

from .models import Donation, Payment
from .serializers import (
    DonationSerializer,
    InitiateDonationSerializer,
    VerifyPaymentSerializer,
    OfflineDonationSerializer,
)
from .utils import create_razorpay_order, verify_razorpay_signature
from core.permissions import IsAdminOnly
from communications.utils import send_email, create_notification

class InitiateDonationView(APIView):
    """
    POST — create a Razorpay order and a pending donation record.
    Frontend uses the returned order_id to open Razorpay checkout.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = InitiateDonationSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data

        # Create Razorpay order
        try:
            order = create_razorpay_order(
                amount=data['amount'],
                currency=data['currency'],
                notes={'user_id': str(request.user.id)},
            )
        except Exception as e:
            return Response(
                {'error': f'Razorpay error: {str(e)}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Save pending donation
        donation = Donation.objects.create(
            donor=request.user,
            project_id=data.get('project_id'),
            amount=data['amount'],
            currency=data['currency'],
            donation_type='one_time',
            status='pending',
            is_anonymous=data.get('is_anonymous', False),
            message=data.get('message', ''),
        )

        # Save payment record with order ID
        Payment.objects.create(
            donation=donation,
            razorpay_order_id=order['id'],
            amount=data['amount'],
            currency=data['currency'],
            status='pending',
        )

        print("================================")
        print("RAZORPAY_KEY_ID:", settings.RAZORPAY_KEY_ID)
        print("================================")

        return Response({
            'donation_id':      donation.id,
            'razorpay_order_id': order['id'],
            'amount':           order['amount'],
            'currency':         order['currency'],
            'key_id':           settings.RAZORPAY_KEY_ID,
        }, status=status.HTTP_201_CREATED)

class VerifyPaymentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = VerifyPaymentSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data     = serializer.validated_data
        donation = get_object_or_404(Donation, id=data['donation_id'], donor=request.user)
        payment  = get_object_or_404(Payment, donation=donation)

        # ── Verify Razorpay signature ──────────────────────────────────────
        is_valid = verify_razorpay_signature(
            order_id=data['razorpay_order_id'],
            payment_id=data['razorpay_payment_id'],
            signature=data['razorpay_signature'],
        )

        if not is_valid:
            payment.status         = 'failed'
            payment.failure_message = 'Signature verification failed.'
            payment.save(update_fields=['status', 'failure_message'])

            donation.status = 'failed'
            donation.save(update_fields=['status'])

            return Response(
                {'error': 'Payment verification failed.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # ── Mark payment captured ──────────────────────────────────────────
        payment.razorpay_payment_id = data['razorpay_payment_id']
        payment.razorpay_signature  = data['razorpay_signature']
        payment.status              = 'succeeded'
        payment.paid_at             = timezone.now()
        payment.save(update_fields=[
            'razorpay_payment_id', 'razorpay_signature',
            'status', 'paid_at'
        ])

        # ── Mark donation completed ────────────────────────────────────────
        donation.status = 'completed'
        donation.save(update_fields=['status'])

        # ── Update project raised amount ───────────────────────────────────
        if donation.project:
            donation.project.raised_amount += donation.amount
            donation.project.save(update_fields=['raised_amount'])

        # ── Send confirmation email ────────────────────────────────────────
        if donation.donor and donation.donor.email:
            send_email(
                recipient_email=donation.donor.email,
                subject=f'Thank you for your donation — {donation.receipt_number}',
                body_html=f"""
                <h2>Donation Confirmed!</h2>
                <p>Dear {donation.donor_display_name},</p>
                <p>We have received your donation of
                <strong>{donation.currency} {donation.amount}</strong>.</p>
                <p><strong>Receipt No:</strong> {donation.receipt_number}</p>
                <p><strong>Project:</strong>
                {donation.project.title if donation.project else 'General Fund'}</p>
                <p><strong>Date:</strong> {donation.donated_at.strftime('%d %B %Y')}</p>
                <p>Thank you for your generosity!</p>
                """,
            )

        # ── Send in-app notification ───────────────────────────────────────
        if donation.donor:
            create_notification(
                recipient=donation.donor,
                notification_type='donation_received',
                title='Donation Confirmed',
                message=(
                    f'Your donation of {donation.currency} {donation.amount} '
                    f'has been received. Receipt: {donation.receipt_number}'
                ),
                action_url=f'/donations/{donation.id}',
            )

        return Response({
            'message':        'Payment verified successfully.',
            'receipt_number': donation.receipt_number,
            'donation':       DonationSerializer(donation).data,
        })

class MyDonationsView(APIView):
    """GET — donor sees their own donation history"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        donations  = Donation.objects.filter(
                         donor=request.user
                     ).select_related('project', 'payment')
        serializer = DonationSerializer(donations, many=True)
        return Response(serializer.data)


class DonationListView(APIView):
    """GET — admin sees all donations"""
    permission_classes = [IsAdminOnly]

    def get(self, request):
        donations = Donation.objects.select_related(
            'donor', 'project', 'payment'
        ).all()

        # Optional filters
        status_filter = request.query_params.get('status')
        type_filter   = request.query_params.get('type')
        if status_filter:
            donations = donations.filter(status=status_filter)
        if type_filter:
            donations = donations.filter(donation_type=type_filter)

        serializer = DonationSerializer(donations, many=True)
        return Response(serializer.data)


class DonationDetailView(APIView):
    """GET — get a single donation (admin or donor who made it)"""
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        donation = get_object_or_404(Donation, pk=pk)

        if request.user.role != 'admin' and donation.donor != request.user:
            return Response({'error': 'Not allowed.'}, status=status.HTTP_403_FORBIDDEN)

        serializer = DonationSerializer(donation)
        return Response(serializer.data)

class OfflineDonationView(APIView):
    permission_classes = [IsAdminOnly]

    def post(self, request):
        serializer = OfflineDonationSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        donation = serializer.save(
            donation_type='offline',
            status='completed',
        )

        if donation.project:
            donation.project.raised_amount += donation.amount
            donation.project.save(update_fields=['raised_amount'])

        # ── Notify donor if email is available ─────────────────────────────
        recipient_email = (
            donation.donor.email if donation.donor else donation.donor_email
        )
        if recipient_email:
            send_email(
                recipient_email=recipient_email,
                subject=f'Donation Receipt — {donation.receipt_number}',
                body_html=f"""
                <h2>Donation Recorded</h2>
                <p>Dear {donation.donor_display_name},</p>
                <p>Your offline donation of
                <strong>{donation.currency} {donation.amount}</strong>
                has been recorded.</p>
                <p><strong>Receipt No:</strong> {donation.receipt_number}</p>
                <p><strong>Method:</strong> Offline</p>
                <p>Thank you!</p>
                """,
            )

        if donation.donor:
            create_notification(
                recipient=donation.donor,
                notification_type='donation_received',
                title='Offline Donation Recorded',
                message=(
                    f'Your donation of {donation.currency} {donation.amount} '
                    f'has been recorded. Receipt: {donation.receipt_number}'
                ),
                action_url=f'/donations/{donation.id}',
            )

        return Response(
            DonationSerializer(donation).data,
            status=status.HTTP_201_CREATED
        )

class DonationStatsView(APIView):
    """GET — admin dashboard stats"""
    permission_classes = [IsAdminOnly]

    def get(self, request):
        from django.db.models import Sum, Count

        total_raised = Donation.objects.filter(
            status='completed'
        ).aggregate(Sum('amount'))['amount__sum'] or 0

        total_count = Donation.objects.filter(status='completed').count()

        by_type = list(
            Donation.objects.values('donation_type').annotate(
                count=Count('id'),
                total=Sum('amount')
            )
        )

        return Response({
            'total_raised': total_raised,
            'total_count':  total_count,
            'by_type':      by_type,
        })