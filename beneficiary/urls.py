from django.urls import path
from .views import (
    BeneficiaryListCreateView, BeneficiaryDetailView,
    BeneficiaryStatsView, BeneficiaryRestoreView,
    BeneficiaryProgressListCreateView, BeneficiaryProgressDetailView,
    BeneficiaryNeedListCreateView, BeneficiaryNeedDetailView,
    BeneficiaryDocumentListCreateView, BeneficiaryDocumentDeleteView,
    BeneficiaryAssignProjectView, BeneficiaryRemoveProjectView,
    BeneficiaryBulkAssignProjectView, BeneficiaryReassignCaseWorkerView,
)

urlpatterns = [
    # ── Core CRUD ──────────────────────────────────────────────
    path('beneficiaries/',                   BeneficiaryListCreateView.as_view(),       name='beneficiary-list'),
    path('beneficiaries/stats/',             BeneficiaryStatsView.as_view(),            name='beneficiary-stats'),
    path('beneficiaries/bulk-assign-project/', BeneficiaryBulkAssignProjectView.as_view(), name='beneficiary-bulk-assign'),
    path('beneficiaries/<uuid:pk>/',          BeneficiaryDetailView.as_view(),           name='beneficiary-detail'),
    path('beneficiaries/<uuid:pk>/restore/',  BeneficiaryRestoreView.as_view(),          name='beneficiary-restore'),

    # ── Progress updates ───────────────────────────────────────
    path('beneficiaries/<uuid:pk>/progress/',                        BeneficiaryProgressListCreateView.as_view(), name='beneficiary-progress'),
    path('beneficiaries/<uuid:pk>/progress/<uuid:update_pk>/',        BeneficiaryProgressDetailView.as_view(),     name='beneficiary-progress-detail'),

    # ── Needs ──────────────────────────────────────────────────
    path('beneficiaries/<uuid:pk>/needs/',                           BeneficiaryNeedListCreateView.as_view(),     name='beneficiary-needs'),
    path('beneficiaries/<uuid:pk>/needs/<uuid:need_pk>/',             BeneficiaryNeedDetailView.as_view(),         name='beneficiary-need-detail'),

    # ── Documents ──────────────────────────────────────────────
    path('beneficiaries/<uuid:pk>/documents/',                       BeneficiaryDocumentListCreateView.as_view(), name='beneficiary-documents'),
    path('beneficiaries/<uuid:pk>/documents/<uuid:doc_pk>/',          BeneficiaryDocumentDeleteView.as_view(),     name='beneficiary-document-delete'),

    # ── Project assignment ─────────────────────────────────────
    path('beneficiaries/<uuid:pk>/assign-project/',                  BeneficiaryAssignProjectView.as_view(),      name='beneficiary-assign-project'),
    path('beneficiaries/<uuid:pk>/remove-project/',                  BeneficiaryRemoveProjectView.as_view(),      name='beneficiary-remove-project'),

    # ── Case worker ────────────────────────────────────────────
    path('beneficiaries/<uuid:pk>/reassign-case-worker/',            BeneficiaryReassignCaseWorkerView.as_view(), name='beneficiary-reassign'),
]