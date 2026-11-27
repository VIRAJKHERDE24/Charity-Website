from rest_framework import serializers
from django.utils.text import slugify
import uuid

from .models import (
    Project,
    ProjectUpdate,
    ProjectMedia,
    ProjectLocation,
)


class ProjectSerializer(serializers.ModelSerializer):
    progress_percentage = serializers.SerializerMethodField()

    city = serializers.CharField(
        source="location.city",
        required=False,
        allow_blank=True,
    )

    country = serializers.CharField(
        source="location.country",
        required=False,
        allow_blank=True,
    )

    class Meta:
        model = Project
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "short_description",
            "status",
            "goal_amount",
            "raised_amount",
            "progress_percentage",
            "start_date",
            "end_date",
            "city",
            "country",
            "cover_image",
            "is_featured",
            "created_at",
            "updated_at",
        ]

        read_only_fields = (
            "slug",
            "raised_amount",
            "created_at",
            "updated_at",
            "created_by",
        )

    def get_progress_percentage(self, obj):
        return obj.progress_percentage

    def create(self, validated_data):
        location_data = validated_data.pop("location", {})

        title = validated_data.get("title")

        slug = slugify(title)

        if Project.objects.filter(slug=slug).exists():
            slug = f"{slug}-{uuid.uuid4().hex[:8]}"

        validated_data["slug"] = slug

        project = Project.objects.create(**validated_data)

        if location_data:
            ProjectLocation.objects.create(
                project=project,
                address="",
                state="",
                city=location_data.get("city", ""),
                country=location_data.get("country", ""),
            )

        return project

    def update(self, instance, validated_data):
        location_data = validated_data.pop("location", {})

        if (
            "title" in validated_data
            and validated_data["title"] != instance.title
        ):
            slug = slugify(validated_data["title"])

            if Project.objects.filter(slug=slug).exclude(pk=instance.pk).exists():
                slug = f"{slug}-{uuid.uuid4().hex[:8]}"

            validated_data["slug"] = slug

        project = super().update(instance, validated_data)

        if location_data:
            location, created = ProjectLocation.objects.get_or_create(
                project=project,
                defaults={
                    "address": "",
                    "city": "",
                    "state": "",
                    "country": "",
                },
            )

            if "city" in location_data:
                location.city = location_data["city"]

            if "country" in location_data:
                location.country = location_data["country"]

            location.save()

        return project


class ProjectListSerializer(serializers.ModelSerializer):
    progress_percentage = serializers.SerializerMethodField()

    city = serializers.CharField(
        source="location.city",
        read_only=True,
        default=""
    )

    country = serializers.CharField(
        source="location.country",
        read_only=True,
        default=""
    )

    class Meta:
        model = Project
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "short_description",
            "status",
            "goal_amount",
            "raised_amount",
            "progress_percentage",
            "city",
            "country",
            "cover_image",
            "start_date",
            "end_date",
            "created_at",
        ]

    def get_progress_percentage(self, obj):
        return obj.progress_percentage


class ProjectUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectUpdate
        fields = "__all__"
        read_only_fields = [
            "id",
            "posted_by",
            "project",
            "created_at",
        ]


class ProjectMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectMedia
        fields = "__all__"
        read_only_fields = [
            "id",
            "project",
            "created_at",
        ]


class ProjectLocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectLocation
        fields = [
            "id",
            "address",
            "city",
            "state",
            "country",
            "latitude",
            "longitude",
        ]
        read_only_fields = ["id"]