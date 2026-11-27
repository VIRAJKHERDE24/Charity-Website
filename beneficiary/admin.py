from django.contrib import admin
from django.utils.html import format_html
from .models import (
    Beneficiary, BeneficiaryProject, BeneficiaryDocument,
    BeneficiaryProgressUpdate, BeneficiaryNeed,
)


class BeneficiaryProjectInline(admin.TabularInline):
    model = BeneficiaryProject
    extra = 0
    fields = ['project', 'enrolled_at', 'exited_at', 'outcome', 'outcome_notes']
    readonly_fields = ['enrolled_at']


class BeneficiaryProgressInline(admin.StackedInline):
    model = BeneficiaryProgressUpdate
    extra = 0
    fields = ['title', 'content', 'project', 'is_public', 'created_by', 'created_at']
    readonly_fields = ['created_by', 'created_at']


class BeneficiaryNeedInline(admin.TabularInline):
    model = BeneficiaryNeed
    extra = 0
    fields = ['category', 'description', 'status', 'estimated_cost', 'fulfilled_at']
    readonly_fields = ['fulfilled_at']


class BeneficiaryDocumentInline(admin.TabularInline):
    model = BeneficiaryDocument
    extra = 0
    fields = ['doc_type', 'title', 'file', 'is_confidential', 'created_by']
    readonly_fields = ['created_by']


@admin.register(Beneficiary)
class BeneficiaryAdmin(admin.ModelAdmin):
    list_display = [
        'full_name', 'status_badge', 'gender', 'age',
        'city', 'country', 'case_worker', 'intake_date',
    ]
    list_filter = ['status', 'gender', 'country']
    search_fields = ['first_name', 'last_name', 'contact_email', 'contact_phone', 'national_id']
    readonly_fields = ['id', 'age', 'created_at', 'updated_at', 'created_by', 'updated_by']
    date_hierarchy = 'intake_date'
    save_on_top = True

    fieldsets = (
        ('Personal Information', {
            'fields': (
                'id', 'first_name', 'last_name', 'gender',
                'date_of_birth', 'national_id', 'profile_image',
            )
        }),
        ('Contact', {
            'fields': (
                'contact_phone', 'contact_email',
                'address', 'city', 'state', 'country', 'postal_code',
            )
        }),
        ('Programme Status', {
            'fields': ('status', 'intake_date', 'graduation_date', 'case_worker')
        }),
        ('Story & Notes', {
            'classes': ('collapse',),
            'fields': ('story', 'needs', 'notes'),
        }),
        ('Audit', {
            'classes': ('collapse',),
            'fields': ('created_at', 'updated_at', 'created_by', 'updated_by'),
        }),
    )

    inlines = [
        BeneficiaryProjectInline,
        BeneficiaryNeedInline,
        BeneficiaryProgressInline,
        BeneficiaryDocumentInline,
    ]

    def status_badge(self, obj):
        colours = {
            'active': '#28a745', 'inactive': '#6c757d',
            'graduated': '#007bff', 'on_hold': '#ffc107',
        }
        colour = colours.get(obj.status, '#6c757d')
        return format_html(
            '<span style="background:{};color:#fff;padding:2px 8px;'
            'border-radius:4px;font-size:11px">{}</span>',
            colour, obj.get_status_display()
        )
    status_badge.short_description = 'Status'

    def get_queryset(self, request):
        qs = super().get_queryset(request).select_related('case_worker').prefetch_related('projects')
        if request.user.is_superuser or request.user.role == 'super_admin':
            return qs
        return qs.filter(case_worker=request.user)

    def save_model(self, request, obj, form, change):
        if not change:
            obj.created_by = request.user
        obj.updated_by = request.user
        super().save_model(request, obj, form, change)

    def save_formset(self, request, form, formset, change):
        instances = formset.save(commit=False)
        for instance in instances:
            if hasattr(instance, 'created_by') and not instance.pk:
                instance.created_by = request.user
            instance.save()
        formset.save_m2m()


@admin.register(BeneficiaryProgressUpdate)
class BeneficiaryProgressUpdateAdmin(admin.ModelAdmin):
    list_display = ['beneficiary', 'title', 'project', 'is_public', 'created_by', 'created_at']
    list_filter = ['is_public', 'project']
    search_fields = ['beneficiary__first_name', 'beneficiary__last_name', 'title']
    readonly_fields = ['created_by', 'created_at']

    def save_model(self, request, obj, form, change):
        if not change:
            obj.created_by = request.user
        super().save_model(request, obj, form, change)


@admin.register(BeneficiaryNeed)
class BeneficiaryNeedAdmin(admin.ModelAdmin):
    list_display = ['beneficiary', 'category', 'status', 'estimated_cost', 'fulfilled_at']
    list_filter = ['category', 'status']
    search_fields = ['beneficiary__first_name', 'beneficiary__last_name']
    readonly_fields = ['fulfilled_at', 'created_at', 'updated_at']
    actions = ['mark_fulfilled']

    def mark_fulfilled(self, request, queryset):
        from django.utils import timezone
        queryset.update(status='fulfilled', fulfilled_at=timezone.now())
    mark_fulfilled.short_description = 'Mark selected needs as fulfilled'


@admin.register(BeneficiaryDocument)
class BeneficiaryDocumentAdmin(admin.ModelAdmin):
    list_display = ['beneficiary', 'doc_type', 'title', 'is_confidential', 'created_by', 'created_at']
    list_filter = ['doc_type', 'is_confidential']
    search_fields = ['beneficiary__first_name', 'beneficiary__last_name', 'title']
    readonly_fields = ['created_by', 'created_at']

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if not (request.user.is_superuser or request.user.role == 'super_admin'):
            qs = qs.filter(is_confidential=False) | qs.filter(
                is_confidential=True, beneficiary__case_worker=request.user
            )
        return qs


@admin.register(BeneficiaryProject)
class BeneficiaryProjectAdmin(admin.ModelAdmin):
    list_display = ['beneficiary', 'project', 'outcome', 'enrolled_at', 'exited_at']
    list_filter = ['outcome', 'project']
    search_fields = ['beneficiary__first_name', 'beneficiary__last_name']
    readonly_fields = ['enrolled_at']