import pytest
from django.urls import reverse
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
User = get_user_model()
from beneficiary.models import (
    Beneficiary, BeneficiaryProject, BeneficiaryProgressUpdate, BeneficiaryNeed
)
from projects.models import Project


@pytest.fixture
def api_client():
    return APIClient()

@pytest.fixture
def admin_user(db):
    user = User(email='admin@test.com', username='admin',
                first_name='Admin', last_name='User', role='admin')
    user.set_password('Admin123!')
    user.save()
    return user

@pytest.fixture
def super_admin(db):
    user = User(email='superadmin@test.com', username='superadmin',
                first_name='Super', last_name='Admin', role='super_admin')
    user.set_password('Admin123!')
    user.save()
    return user

@pytest.fixture
def donor_user(db):
    user = User(email='donor@test.com', username='donor',
                first_name='Donor', last_name='User', role='donor')
    user.set_password('Donor123!')
    user.save()
    return user

@pytest.fixture
def active_project(db, admin_user):
    return Project.objects.create(
        title='Active Project', slug='active-project',
        description='Desc', short_description='Short',
        status='active',
        goal_amount=10000, start_date='2025-01-01', end_date='2025-12-31',
        created_by=admin_user,
    )

@pytest.fixture
def beneficiary(db, admin_user):
    return Beneficiary.objects.create(
        first_name='Jane', last_name='Doe', gender='F',
        status='active', city='Mumbai', country='India',
        contact_email='jane@example.com',
        case_worker=admin_user, created_by=admin_user,
    )


@pytest.mark.django_db
class TestBeneficiaryAccess:
    def test_unauthenticated_blocked(self, api_client):
        assert api_client.get(reverse('beneficiaries-list')).status_code == 401

    def test_donor_blocked(self, api_client, donor_user):
        api_client.force_authenticate(user=donor_user)
        assert api_client.get(reverse('beneficiaries-list')).status_code == 403

    def test_admin_can_list(self, api_client, admin_user, beneficiary):
        api_client.force_authenticate(user=admin_user)
        response = api_client.get(reverse('beneficiaries-list'))
        assert response.status_code == 200
        assert response.data['count'] >= 1


@pytest.mark.django_db
class TestBeneficiaryCRUD:
    def test_create(self, api_client, admin_user):
        api_client.force_authenticate(user=admin_user)
        data = {
            'first_name': 'John', 'last_name': 'Smith', 'gender': 'M',
            'status': 'active', 'city': 'Delhi', 'country': 'India',
            'contact_email': 'john@example.com', 'intake_date': '2025-01-15',
        }
        response = api_client.post(reverse('beneficiaries-list'), data, format='json')
        assert response.status_code == 201
        assert Beneficiary.objects.filter(contact_email='john@example.com').exists()

    def test_retrieve(self, api_client, admin_user, beneficiary):
        api_client.force_authenticate(user=admin_user)
        response = api_client.get(reverse('beneficiaries-detail', kwargs={'pk': beneficiary.pk}))
        assert response.status_code == 200
        assert response.data['full_name'] == 'Jane Doe'

    def test_partial_update(self, api_client, admin_user, beneficiary):
        api_client.force_authenticate(user=admin_user)
        response = api_client.patch(
            reverse('beneficiaries-detail', kwargs={'pk': beneficiary.pk}),
            {'city': 'Chennai'}, format='json'
        )
        assert response.status_code == 200
        beneficiary.refresh_from_db()
        assert beneficiary.city == 'Chennai'

    def test_soft_delete(self, api_client, admin_user, beneficiary):
        api_client.force_authenticate(user=admin_user)
        api_client.delete(reverse('beneficiaries-detail', kwargs={'pk': beneficiary.pk}))
        assert not Beneficiary.objects.filter(pk=beneficiary.pk).exists()
        assert Beneficiary.all_objects.filter(pk=beneficiary.pk).exists()

    def test_restore(self, api_client, admin_user, beneficiary):
        beneficiary.delete(deleted_by=admin_user)
        api_client.force_authenticate(user=admin_user)
        response = api_client.post(reverse('beneficiaries-restore', kwargs={'pk': beneficiary.pk}))
        assert response.status_code == 200
        beneficiary.refresh_from_db()
        assert beneficiary.deleted_at is None


@pytest.mark.django_db
class TestValidation:
    def test_graduated_requires_graduation_date(self, api_client, admin_user, beneficiary):
        api_client.force_authenticate(user=admin_user)
        response = api_client.patch(
            reverse('beneficiaries-detail', kwargs={'pk': beneficiary.pk}),
            {'status': 'graduated'}, format='json'
        )
        assert response.status_code == 400
        assert 'graduation_date' in str(response.data)

    def test_graduated_with_date_passes(self, api_client, admin_user, beneficiary):
        api_client.force_authenticate(user=admin_user)
        response = api_client.patch(
            reverse('beneficiaries-detail', kwargs={'pk': beneficiary.pk}),
            {'status': 'graduated', 'graduation_date': '2025-06-01'}, format='json'
        )
        assert response.status_code == 200

    def test_case_worker_must_be_admin(self, api_client, admin_user, donor_user):
        api_client.force_authenticate(user=admin_user)
        response = api_client.post(
            reverse('beneficiaries-list'),
            {'first_name': 'Test', 'last_name': 'X', 'case_worker': str(donor_user.pk)},
            format='json'
        )
        assert response.status_code == 400


@pytest.mark.django_db
class TestProgressUpdates:
    def test_add(self, api_client, admin_user, beneficiary):
        api_client.force_authenticate(user=admin_user)
        response = api_client.post(
            reverse('beneficiaries-progress', kwargs={'pk': beneficiary.pk}),
            {'title': 'Week 1', 'content': 'Good progress.', 'is_public': False},
            format='json'
        )
        assert response.status_code == 201

    def test_list(self, api_client, admin_user, beneficiary):
        BeneficiaryProgressUpdate.objects.create(
            beneficiary=beneficiary, title='T', content='C', created_by=admin_user
        )
        api_client.force_authenticate(user=admin_user)
        response = api_client.get(reverse('beneficiaries-progress', kwargs={'pk': beneficiary.pk}))
        assert response.status_code == 200
        assert len(response.data) == 1


@pytest.mark.django_db
class TestNeeds:
    def test_add_need(self, api_client, admin_user, beneficiary):
        api_client.force_authenticate(user=admin_user)
        response = api_client.post(
            reverse('beneficiaries-needs', kwargs={'pk': beneficiary.pk}),
            {'category': 'education', 'description': 'School fees.', 'estimated_cost': '500.00'},
            format='json'
        )
        assert response.status_code == 201

    def test_fulfill_sets_fulfilled_at(self, api_client, admin_user, beneficiary):
        need = BeneficiaryNeed.objects.create(
            beneficiary=beneficiary, category='education',
            description='School fees', created_by=admin_user
        )
        api_client.force_authenticate(user=admin_user)
        response = api_client.patch(
            reverse('beneficiaries-need-detail', kwargs={'pk': beneficiary.pk, 'need_pk': need.pk}),
            {'status': 'fulfilled'}, format='json'
        )
        assert response.status_code == 200
        need.refresh_from_db()
        assert need.fulfilled_at is not None


@pytest.mark.django_db
class TestProjectAssignment:
    def test_assign(self, api_client, admin_user, beneficiary, active_project):
        api_client.force_authenticate(user=admin_user)
        response = api_client.post(
            reverse('beneficiaries-assign-project', kwargs={'pk': beneficiary.pk}),
            {'project_id': str(active_project.pk)}, format='json'
        )
        assert response.status_code == 201

    def test_duplicate_rejected(self, api_client, admin_user, beneficiary, active_project):
        BeneficiaryProject.objects.create(
            beneficiary=beneficiary, project=active_project, created_by=admin_user
        )
        api_client.force_authenticate(user=admin_user)
        response = api_client.post(
            reverse('beneficiaries-assign-project', kwargs={'pk': beneficiary.pk}),
            {'project_id': str(active_project.pk)}, format='json'
        )
        assert response.status_code == 400

    def test_remove_records_outcome(self, api_client, admin_user, beneficiary, active_project):
        BeneficiaryProject.objects.create(
            beneficiary=beneficiary, project=active_project, created_by=admin_user
        )
        api_client.force_authenticate(user=admin_user)
        response = api_client.post(
            reverse('beneficiaries-remove-project', kwargs={'pk': beneficiary.pk}),
            {'project_id': str(active_project.pk), 'outcome': 'completed'},
            format='json'
        )
        assert response.status_code == 200
        m = BeneficiaryProject.objects.get(beneficiary=beneficiary, project=active_project)
        assert m.outcome == 'completed'
        assert m.exited_at is not None

    def test_bulk_assign(self, api_client, admin_user, active_project, db):
        bs = [
            Beneficiary.objects.create(
                first_name=f'B{i}', last_name='T',
                status='active', created_by=admin_user
            ) for i in range(3)
        ]
        api_client.force_authenticate(user=admin_user)
        response = api_client.post(
            reverse('beneficiaries-bulk-assign-project'),
            {'beneficiary_ids': [str(b.pk) for b in bs], 'project_id': str(active_project.pk)},
            format='json'
        )
        assert response.status_code == 200
        assert response.data['enrolled'] == 3


@pytest.mark.django_db
class TestModelUnit:
    def test_full_name(self, beneficiary):
        assert beneficiary.full_name == 'Jane Doe'

    def test_age(self, db, admin_user):
        from datetime import date
        b = Beneficiary.objects.create(
            first_name='A', last_name='B',
            date_of_birth=date(2000, 1, 1), created_by=admin_user
        )
        assert b.age >= 24

    def test_age_none_without_dob(self, beneficiary):
        assert beneficiary.age is None
