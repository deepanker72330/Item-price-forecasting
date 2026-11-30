from rest_framework import serializers
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError


class Userserializer(serializers.ModelSerializer):
    username = serializers.EmailField()
    password = serializers.CharField(max_length=128, min_length=8, write_only=True)
    

    class Meta:
        model = User
        fields = ['username', 'password']

    def validate(self, attrs):
        attrs['username'] = attrs['username'].strip().lower()
        if User.objects.filter(username__iexact=attrs['username']).exists():
            raise serializers.ValidationError({'username': 'An account with this email already exists.'})
        try:
            validate_password(attrs['password'], user=User(username=attrs['username']))
        except ValidationError as exc:
            raise serializers.ValidationError({'password': list(exc.messages)})
        return super().validate(attrs)

    def create(self, data):
        return User.objects.create_user(**data)


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.RegexField(r'^\d{6}$')
    new_password = serializers.CharField(min_length=8, max_length=128, write_only=True)
