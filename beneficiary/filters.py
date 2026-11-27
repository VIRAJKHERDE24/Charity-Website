import django_filters
from .models import Beneficiary


class BeneficiaryFilter(django_filters.FilterSet):
    status = django_filters.ChoiceFilter(choices=Beneficiary.Status.choices)
    gender = django_filters.ChoiceFilter(choices=Beneficiary.Gender.choices)
    country = django_filters.CharFilter(lookup_expr='iexact')
    city = django_filters.CharFilter(lookup_expr='icontains')
    case_worker = django_filters.UUIDFilter(field_name='case_worker__id')
    project = django_filters.UUIDFilter(field_name='projects__id')

    age_min = django_filters.NumberFilter(method='filter_age_min')
    age_max = django_filters.NumberFilter(method='filter_age_max')

    intake_from = django_filters.DateFilter(field_name='intake_date', lookup_expr='gte')
    intake_to = django_filters.DateFilter(field_name='intake_date', lookup_expr='lte')

    has_case_worker = django_filters.BooleanFilter(method='filter_has_case_worker')

    class Meta:
        model = Beneficiary
        fields = ['status', 'gender', 'country', 'city', 'case_worker', 'project']

    def filter_age_min(self, queryset, name, value):
        from datetime import date
        from dateutil.relativedelta import relativedelta
        cutoff = date.today() - relativedelta(years=int(value))
        return queryset.filter(date_of_birth__lte=cutoff)

    def filter_age_max(self, queryset, name, value):
        from datetime import date
        from dateutil.relativedelta import relativedelta
        cutoff = date.today() - relativedelta(years=int(value))
        return queryset.filter(date_of_birth__gte=cutoff)

    def filter_has_case_worker(self, queryset, name, value):
        if value:
            return queryset.filter(case_worker__isnull=False)
        return queryset.filter(case_worker__isnull=True)