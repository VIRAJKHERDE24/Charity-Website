# reporting/views.py

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Sum, Count, Avg, Q
from django.db.models.functions import TruncMonth
from django.utils import timezone
from datetime import timedelta
from rest_framework.permissions import AllowAny
from core.permissions import IsAdminOnly


def get_date_range(request):
    """
    Helper — extract optional date filters from query params.
    Usage: /reporting/donations/?start=2024-01-01&end=2024-12-31
    """
    start = request.query_params.get('start')
    end   = request.query_params.get('end')
    return start, end


class DonationReportView(APIView):
    """
    GET /api/v1/reports/donations/
    Full donation report with breakdowns by type, currency, project, month.
    """
    permission_classes = [IsAdminOnly]

    def get(self, request):
        from donations.models import Donation

        qs = Donation.objects.filter(status='completed')

        # Optional date range filter
        start, end = get_date_range(request)
        if start:
            qs = qs.filter(donated_at__date__gte=start)
        if end:
            qs = qs.filter(donated_at__date__lte=end)

        # ── Core totals ────────────────────────────────────────────────────
        totals = qs.aggregate(
            total_raised=Sum('amount'),
            total_donations=Count('id'),
            average_donation=Avg('amount'),
        )

        # ── By donation type ───────────────────────────────────────────────
        online = qs.filter(donation_type='one_time').aggregate(
            count=Count('id'), total=Sum('amount')
        )
        offline = qs.filter(donation_type='offline').aggregate(
            count=Count('id'), total=Sum('amount')
        )

        # ── By currency ────────────────────────────────────────────────────
        by_currency = list(
            qs.values('currency')
            .annotate(total=Sum('amount'), count=Count('id'))
            .order_by('-total')
        )

        # ── By project ─────────────────────────────────────────────────────
        by_project = list(
            qs.filter(project__isnull=False)
            .values('project__id', 'project__title')
            .annotate(total=Sum('amount'), count=Count('id'))
            .order_by('-total')
        )

        # ── By month ───────────────────────────────────────────────────────
        by_month = list(
            qs.annotate(month=TruncMonth('donated_at'))
            .values('month')
            .annotate(total=Sum('amount'), count=Count('id'))
            .order_by('month')
        )
        # Format month as string for JSON
        for entry in by_month:
            if entry['month']:
                entry['month'] = entry['month'].strftime('%Y-%m')

        # ── Top 5 donors ───────────────────────────────────────────────────
        top_donors = list(
            qs.filter(donor__isnull=False, is_anonymous=False)
            .values('donor__id', 'donor__first_name', 'donor__last_name', 'donor__email')
            .annotate(total=Sum('amount'), count=Count('id'))
            .order_by('-total')[:5]
        )

        return Response({
            'total_raised':     totals['total_raised'] or 0,
            'total_donations':  totals['total_donations'] or 0,
            'average_donation': round(totals['average_donation'] or 0, 2),
            'online_count':     online['count'] or 0,
            'offline_count':    offline['count'] or 0,
            'online_total':     online['total'] or 0,
            'offline_total':    offline['total'] or 0,
            'by_currency':      by_currency,
            'by_project':       by_project,
            'by_month':         by_month,
            'top_donors':       top_donors,
        })


class VolunteerReportView(APIView):
    """
    GET /api/v1/reports/volunteers/
    Volunteer stats — headcount, hours, assignments.
    """
    permission_classes = [IsAdminOnly]

    def get(self, request):
        from volunteer.models import VolunteerProfile, VolunteerAssignment, VolunteerHours

        # ── Headcount ──────────────────────────────────────────────────────
        total_volunteers   = VolunteerProfile.objects.count()
        active_volunteers  = VolunteerProfile.objects.filter(status='active').count()
        pending_volunteers = VolunteerProfile.objects.filter(status='pending').count()

        # ── Hours ──────────────────────────────────────────────────────────
        hours_qs = VolunteerHours.objects.all()

        start, end = get_date_range(request)
        if start:
            hours_qs = hours_qs.filter(date__gte=start)
        if end:
            hours_qs = hours_qs.filter(date__lte=end)

        total_hours_logged   = hours_qs.aggregate(
            total=Sum('hours')
        )['total'] or 0

        total_hours_approved = hours_qs.filter(status='approved').aggregate(
            total=Sum('hours')
        )['total'] or 0

        # ── Hours by project ───────────────────────────────────────────────
        hours_by_project = list(
            hours_qs.filter(status='approved')
            .values('project__id', 'project__title')
            .annotate(total_hours=Sum('hours'), volunteer_count=Count('volunteer', distinct=True))
            .order_by('-total_hours')
        )

        # ── Top 5 volunteers by hours ──────────────────────────────────────
        hours_by_volunteer = list(
            hours_qs.filter(status='approved')
            .values(
                'volunteer__id',
                'volunteer__user__first_name',
                'volunteer__user__last_name',
                'volunteer__user__email',
            )
            .annotate(total_hours=Sum('hours'))
            .order_by('-total_hours')[:5]
        )

        # ── Assignments by status ──────────────────────────────────────────
        assignments_by_status = list(
            VolunteerAssignment.objects.values('status')
            .annotate(count=Count('id'))
        )

        return Response({
            'total_volunteers':      total_volunteers,
            'active_volunteers':     active_volunteers,
            'pending_volunteers':    pending_volunteers,
            'total_hours_logged':    total_hours_logged,
            'total_hours_approved':  total_hours_approved,
            'hours_by_project':      hours_by_project,
            'hours_by_volunteer':    hours_by_volunteer,
            'assignments_by_status': assignments_by_status,
        })


class ProjectReportView(APIView):
    """
    GET /api/v1/reports/projects/
    Project stats — counts, funding progress, breakdown by status.
    """
    permission_classes = [IsAdminOnly]

    def get(self, request):
        from projects.models import Project

        qs = Project.objects.all()

        # Optional status filter
        status_filter = request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)

        # ── Totals ─────────────────────────────────────────────────────────
        totals = qs.aggregate(
            total_projects=Count('id'),
            total_goal=Sum('goal_amount'),
            total_raised=Sum('raised_amount'),
        )

        active_count    = qs.filter(status='active').count()
        completed_count = qs.filter(status='completed').count()

        # ── By status ──────────────────────────────────────────────────────
        by_status = list(
            qs.values('status').annotate(count=Count('id'))
        )

        # ── By location ─────────────────────────────────────────────────────
        by_location = list(
            qs.exclude(location__city='')
            .values('location__city')
            .annotate(count=Count('id'))
            .order_by('-count')
        )
        for item in by_location:
            item['location'] = item.pop('location__city')

        # ── Per-project progress summary ───────────────────────────────────
        progress_summary = []
        for project in qs.order_by('-created_at')[:10]:
            progress_summary.append({
                'id':                  project.id,
                'title':               project.title,
                'status':              project.status,
                'goal_amount':         project.goal_amount,
                'raised_amount':       project.raised_amount,
                'progress_percentage': project.progress_percentage,
                'is_goal_reached':     project.is_goal_reached,
                'volunteer_count':     project.volunteers.count(),
                'beneficiary_count':   project.beneficiaries.count(),
                'donation_count':      project.donations.filter(status='completed').count(),
            })

        return Response({
            'total_projects':      totals['total_projects'] or 0,
            'active_projects':     active_count,
            'completed_projects':  completed_count,
            'total_goal_amount':   totals['total_goal'] or 0,
            'total_raised_amount': totals['total_raised'] or 0,
            'by_status':           by_status,
            'by_location':         by_location,
            'progress_summary':    progress_summary,
        })


class BeneficiaryReportView(APIView):
    """
    GET /api/v1/reports/beneficiaries/
    Beneficiary stats — counts by status, gender, country, project.
    """
    permission_classes = [IsAdminOnly]

    def get(self, request):
        from beneficiary.models import Beneficiary

        qs = Beneficiary.objects.all()

        # ── Totals ─────────────────────────────────────────────────────────
        total_beneficiaries = qs.count()
        active_count        = qs.filter(status='active').count()
        completed_count     = qs.filter(status='completed').count()

        # ── By gender ──────────────────────────────────────────────────────
        by_gender = list(
            qs.values('gender').annotate(count=Count('id'))
        )

        # ── By location ─────────────────────────────────────────────────────
        by_location = list(
            qs.exclude(city='')
            .values('city')
            .annotate(count=Count('id'))
            .order_by('-count')[:10]
        )
        for item in by_location:
            item['location'] = item.pop('city')

        # ── By project ─────────────────────────────────────────────────────
        by_project = list(
            qs.filter(projects__isnull=False)
            .values('projects__id', 'projects__title')
            .annotate(count=Count('id'))
            .order_by('-count')
        )
        for item in by_project:
            item['project__id'] = item.pop('projects__id')
            item['project__title'] = item.pop('projects__title')

        # ── By status ──────────────────────────────────────────────────────
        by_status = list(
            qs.values('status').annotate(count=Count('id'))
        )

        return Response({
            'total_beneficiaries': total_beneficiaries,
            'active_count':        active_count,
            'completed_count':     completed_count,
            'by_gender':           by_gender,
            'by_location':         by_location,
            'by_project':          by_project,
            'by_status':           by_status,
        })


class SummaryReportView(APIView):
    """
    GET /api/v1/reports/summary/
    Single endpoint for the admin dashboard — all key numbers in one call.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        from donations.models import Donation
        from volunteer.models import VolunteerProfile, VolunteerHours
        from projects.models import Project
        from beneficiary.models import Beneficiary
        from donations.serializers import DonationSerializer
        from projects.serializers import ProjectListSerializer

        # ── Donations ──────────────────────────────────────────────────────
        donation_totals = Donation.objects.filter(status='completed').aggregate(
            total_raised=Sum('amount'),
            total_count=Count('id'),
        )

        # ── Volunteers ─────────────────────────────────────────────────────
        total_volunteers  = VolunteerProfile.objects.count()
        active_volunteers = VolunteerProfile.objects.filter(status='active').count()
        hours_approved    = VolunteerHours.objects.filter(
            status='approved'
        ).aggregate(total=Sum('hours'))['total'] or 0

        # ── Projects ───────────────────────────────────────────────────────
        total_projects  = Project.objects.count()
        active_projects = Project.objects.filter(status='active').count()

        # ── Beneficiaries ──────────────────────────────────────────────────
        total_beneficiaries  = Beneficiary.objects.count()
        active_beneficiaries = Beneficiary.objects.filter(status='active').count()

        # ── Recent activity ────────────────────────────────────────────────
        recent_donations = Donation.objects.filter(
            status='completed'
        ).select_related('donor', 'project').order_by('-donated_at')[:5]

        recent_projects = Project.objects.order_by('-created_at')[:5]

        return Response({
            'total_raised':          donation_totals['total_raised'] or 0,
            'total_donations':       donation_totals['total_count'] or 0,
            'total_volunteers':      total_volunteers,
            'active_volunteers':     active_volunteers,
            'total_projects':        total_projects,
            'active_projects':       active_projects,
            'total_beneficiaries':   total_beneficiaries,
            'active_beneficiaries':  active_beneficiaries,
            'total_hours_approved':  hours_approved,
            'recent_donations': [
                {
                    'id':              d.id,
                    'donor':           d.donor_display_name,
                    'amount':          d.amount,
                    'currency':        d.currency,
                    'project':         d.project.title if d.project else None,
                    'donated_at':      d.donated_at,
                    'receipt_number':  d.receipt_number,
                }
                for d in recent_donations
            ],
            'recent_projects': [
                {
                    'id':                  p.id,
                    'title':               p.title,
                    'status':              p.status,
                    'progress_percentage': p.progress_percentage,
                    'raised_amount':       p.raised_amount,
                    'goal_amount':         p.goal_amount,
                }
                for p in recent_projects
            ],
        })


class ExportReportView(APIView):
    """
    GET /api/v1/reports/export/?type=donations&format=csv
    Export any report as CSV.
    Supported types: donations, volunteers, projects, beneficiaries
    """
    permission_classes = [IsAdminOnly]

    def get(self, request):
        import csv
        from django.http import HttpResponse

        report_type   = request.query_params.get('type', 'donations')
        start, end    = get_date_range(request)

        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = (
            f'attachment; filename="{report_type}_report.csv"'
        )

        writer = csv.writer(response)

        if report_type == 'donations':
            from donations.models import Donation

            qs = Donation.objects.filter(
                status='completed'
            ).select_related('donor', 'project').order_by('-donated_at')

            if start:
                qs = qs.filter(donated_at__date__gte=start)
            if end:
                qs = qs.filter(donated_at__date__lte=end)

            writer.writerow([
                'Receipt No', 'Donor', 'Email', 'Project',
                'Amount', 'Currency', 'Type', 'Date'
            ])
            for d in qs:
                writer.writerow([
                    d.receipt_number,
                    d.donor_display_name,
                    d.donor.email if d.donor else d.donor_email,
                    d.project.title if d.project else 'General Fund',
                    d.amount,
                    d.currency,
                    d.donation_type,
                    d.donated_at.strftime('%Y-%m-%d'),
                ])

        elif report_type == 'volunteers':
            from volunteer.models import VolunteerHours

            qs = VolunteerHours.objects.filter(
                status='approved'
            ).select_related('volunteer__user', 'project').order_by('-date')

            if start:
                qs = qs.filter(date__gte=start)
            if end:
                qs = qs.filter(date__lte=end)

            writer.writerow([
                'Volunteer', 'Email', 'Project',
                'Date', 'Hours', 'Description'
            ])
            for h in qs:
                writer.writerow([
                    h.volunteer.user.get_full_name(),
                    h.volunteer.user.email,
                    h.project.title,
                    h.date.strftime('%Y-%m-%d'),
                    h.hours,
                    h.description,
                ])

        elif report_type == 'projects':
            from projects.models import Project

            qs = Project.objects.all().order_by('-created_at')

            writer.writerow([
                'Title', 'Status', 'Goal Amount', 'Raised Amount',
                'Progress %', 'location', 'Start Date', 'End Date'
            ])
            for p in qs:
                try:
                    loc_str = str(p.location)
                except Exception:
                    loc_str = ''
                writer.writerow([
                    p.title,
                    p.status,
                    p.goal_amount,
                    p.raised_amount,
                    p.progress_percentage,
                    loc_str,
                    p.start_date,
                    p.end_date or '',
                ])

        elif report_type == 'beneficiaries':
            from beneficiary.models import Beneficiary

            qs = Beneficiary.objects.all().order_by('-created_at')

            writer.writerow([
                'Name', 'Gender', 'Age', 'City',
                'Country', 'Status', 'Project'
            ])
            for b in qs:
                first_membership = b.project_memberships.select_related('project').first()
                proj_title = first_membership.project.title if first_membership else ''
                writer.writerow([
                    b.full_name,
                    b.gender,
                    b.age or '',
                    b.city,
                    b.country,
                    b.status,
                    proj_title,
                ])

        else:
            return Response(
                {'error': 'Invalid type. Use: donations, volunteers, projects, beneficiaries'},
                status=400
            )

        return response