from rest_framework import serializers
from .models import (
    Beneficiary, BeneficiaryProject, BeneficiaryDocument,
    BeneficiaryProgressUpdate, BeneficiaryNeed,
)

class BeneficiarySerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField()
    age = serializers.ReadOnlyField()
    project_title = serializers.SerializerMethodField()

    class Meta:
        model = Beneficiary
        fields = "__all__"

    def get_project_title(self, obj):
        project = obj.projects.first()
        return project.title if project else None

class BeneficiaryProgressUpdateSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()
    project_title = serializers.CharField(source='project.title', read_only=True, default=None)

    class Meta:
        model = BeneficiaryProgressUpdate
        fields = [
            'id', 'title', 'content', 'is_public',
            'project', 'project_title',
            'created_by_name', 'created_at',
        ]
        read_only_fields = ['id', 'created_at', 'created_by_name', 'project_title']

    def get_created_by_name(self, obj):
        return obj.created_by.full_name if obj.created_by else 'Staff'


class BeneficiaryNeedSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    fulfilled_by_project_title = serializers.CharField(
        source='fulfilled_by_project.title', read_only=True, default=None
    )

    class Meta:
        model = BeneficiaryNeed
        fields = [
            'id', 'category', 'category_display', 'description',
            'status', 'status_display', 'estimated_cost',
            'fulfilled_at', 'fulfilled_by_project', 'fulfilled_by_project_title',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at', 'category_display', 'status_display',
                            'fulfilled_by_project_title']


class BeneficiaryDocumentSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.SerializerMethodField()
    doc_type_display = serializers.CharField(source='get_doc_type_display', read_only=True)

    class Meta:
        model = BeneficiaryDocument
        fields = [
            'id', 'doc_type', 'doc_type_display', 'title',
            'file', 'description', 'is_confidential',
            'uploaded_by_name', 'created_at',
        ]
        read_only_fields = ['id', 'created_at', 'doc_type_display', 'uploaded_by_name']

    def get_uploaded_by_name(self, obj):
        return obj.created_by.full_name if obj.created_by else 'Staff'


class BeneficiaryProjectSerializer(serializers.ModelSerializer):
    project_title = serializers.CharField(source='project.title', read_only=True)
    project_status = serializers.CharField(source='project.status', read_only=True)
    outcome_display = serializers.CharField(source='get_outcome_display', read_only=True)

    class Meta:
        model = BeneficiaryProject
        fields = [
            'id', 'project', 'project_title', 'project_status',
            'enrolled_at', 'exited_at', 'outcome', 'outcome_display', 'outcome_notes',
        ]
        read_only_fields = ['id', 'enrolled_at', 'project_title', 'project_status', 'outcome_display']


class BeneficiaryListSerializer(serializers.ModelSerializer):
    age = serializers.ReadOnlyField()
    full_name = serializers.ReadOnlyField()

    case_worker_name = serializers.SerializerMethodField()
    active_project_count = serializers.SerializerMethodField()
    project_title = serializers.SerializerMethodField()

    class Meta:
        model = Beneficiary
        fields = [
            "id",
            "first_name",
            "last_name",
            "full_name",
            "gender",
            "age",
            "status",
            "city",
            "country",
            "profile_image",
            "intake_date",
            "case_worker_name",
            "active_project_count",
            "project_title",
            "created_at",
        ]

    def get_case_worker_name(self, obj):
        return obj.case_worker.full_name if obj.case_worker else None

    def get_active_project_count(self, obj):
        return obj.projects.count()

    def get_project_title(self, obj):
        project = obj.projects.first()
        return project.title if project else None


class BeneficiaryWriteSerializer(serializers.ModelSerializer):
    project = serializers.IntegerField(required=False, write_only=True)

    class Meta:
        model = Beneficiary
        fields = [
            'first_name', 'last_name', 'gender', 'date_of_birth', 'national_id',
            'contact_phone', 'contact_email',
            'address', 'city', 'state', 'country', 'postal_code',
            'status', 'intake_date', 'graduation_date',
            'profile_image', 'story', 'needs', 'notes',
            'case_worker', 'project',
        ]

    def validate(self, attrs):
        status = attrs.get('status', getattr(self.instance, 'status', None))
        graduation_date = attrs.get('graduation_date', getattr(self.instance, 'graduation_date', None))
        # if status == 'graduated' and not graduation_date:
        #     raise serializers.ValidationError(
        #         {'graduation_date': 'A graduation date is required when status is "graduated".'}
        #     )
        import datetime
        date_of_birth = attrs.get('date_of_birth')
        if date_of_birth and date_of_birth > datetime.date.today():
            raise serializers.ValidationError(
                {'date_of_birth': 'Date of birth cannot be in the future.'}
            )
        return attrs

    def validate_case_worker(self, value):
        if value and value.role not in ('admin', 'super_admin'):
            raise serializers.ValidationError('Case worker must be an admin or super admin.')
        return value

    def create(self, validated_data):
        project_id = validated_data.pop('project', None)
        beneficiary = super().create(validated_data)
        if project_id:
            from projects.models import Project
            try:
                project = Project.objects.get(id=project_id)
                BeneficiaryProject.objects.create(
                    beneficiary=beneficiary,
                    project=project,
                    created_by=self.context['request'].user
                )
            except Project.DoesNotExist:
                pass
        return beneficiary
    def update(self, instance, validated_data):
        project_id = validated_data.pop("project", None)

        instance = super().update(instance, validated_data)

        if project_id is not None:
            from projects.models import Project

            try:
                project = Project.objects.get(id=project_id)

                # Remove old project assignments
                BeneficiaryProject.objects.filter(
                    beneficiary=instance
                ).delete()

                # Create new assignment
                BeneficiaryProject.objects.create(
                    beneficiary=instance,
                    project=project,
                    created_by=self.context["request"].user
                )

            except Project.DoesNotExist:
                pass

        return instance


class BeneficiaryDetailSerializer(serializers.ModelSerializer):
    age = serializers.ReadOnlyField()
    full_name = serializers.ReadOnlyField()
    case_worker_name = serializers.SerializerMethodField()
    case_worker_email = serializers.SerializerMethodField()
    gender_display = serializers.CharField(source='get_gender_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    project_title = serializers.SerializerMethodField()
    project = serializers.SerializerMethodField()

    progress_updates = BeneficiaryProgressUpdateSerializer(many=True, read_only=True)
    structured_needs = BeneficiaryNeedSerializer(many=True, read_only=True)
    project_memberships = BeneficiaryProjectSerializer(many=True, read_only=True)

    class Meta:
        model = Beneficiary
        fields = [
            'id', 'full_name', 'first_name', 'last_name',
            'gender', 'gender_display', 'age', 'date_of_birth',
            'contact_phone', 'contact_email',
            'address', 'city', 'state', 'country', 'postal_code',
            'status', 'status_display', 'intake_date', 'graduation_date',
            'profile_image', 'story', 'needs', 'notes',
            'case_worker', 'case_worker_name', 'case_worker_email',
            'progress_updates', 'structured_needs', 'project_memberships',
            'project_title', 'created_at', 'updated_at','project',
        ]
        read_only_fields = [
            'id', 'full_name', 'age', 'gender_display', 'status_display',
            'case_worker_name', 'case_worker_email',
            'progress_updates', 'structured_needs', 'project_memberships',
            'project_title', 'created_at', 'updated_at',
        ]

    def get_case_worker_name(self, obj):
        return obj.case_worker.full_name if obj.case_worker else None

    def get_case_worker_email(self, obj):
        return obj.case_worker.email if obj.case_worker else None

    def get_project_title(self, obj):
        m = obj.project_memberships.first()
        return m.project.title if m else None
    
    def get_project(self, obj):
        membership = obj.project_memberships.first()
        return membership.project.id if membership else None


class ReassignCaseWorkerSerializer(serializers.Serializer):
    case_worker_id = serializers.UUIDField()

    def validate_case_worker_id(self, value):
        from users.models import CustomUser  
        try:
            user = CustomUser.objects.get(id=value)
            print(f"User role: {repr(user.role)}")
            if user.role not in ('admin'):
                raise serializers.ValidationError('User must be an admin.')
            return value
        except CustomUser.DoesNotExist:
            raise serializers.ValidationError('User not found.')


class BulkAssignProjectSerializer(serializers.Serializer):
    beneficiary_ids = serializers.ListField(child=serializers.UUIDField(), min_length=1)
    project_id = serializers.IntegerField()

    def validate_project_id(self, value):
        from projects.models import Project
        if not Project.objects.filter(id=value, status='active').exists():
            raise serializers.ValidationError('Active project not found.')
        return value