from typing import Any

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import serializers

from accounts.models import User
from catalog.serializers import EstablishmentSummarySerializer, EstablishmentWriteSerializer


class RegistrationSerializer(serializers.ModelSerializer):
    """Signs up a merchant: creates the user and their establishment in one transaction."""

    password = serializers.CharField(write_only=True, trim_whitespace=False)
    establishment = EstablishmentWriteSerializer(write_only=True)

    class Meta:
        model = User
        fields = ["username", "email", "password", "establishment"]

    def validate_username(self, value: str) -> str:
        # Login is case sensitive: "BarDaOrla" and "bardaorla" as two accounts would confuse users.
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("Já existe uma conta com este nome de usuário.")
        return value

    def validate_email(self, value: str) -> str:
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("Já existe uma conta com este e-mail.")
        return email

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        candidate = User(username=attrs["username"], email=attrs["email"])
        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": list(error.messages)}) from error
        return attrs

    def create(self, validated_data: dict[str, Any]) -> User:
        establishment_data = validated_data.pop("establishment")
        with transaction.atomic():
            user = User.objects.create_user(**validated_data)
            self.fields["establishment"].create({**establishment_data, "owner": user})
        return user


class MeSerializer(serializers.ModelSerializer):
    establishment = EstablishmentSummarySerializer(read_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "establishment"]
        read_only_fields = fields
