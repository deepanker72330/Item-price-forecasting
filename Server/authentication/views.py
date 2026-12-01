from datetime import timedelta
import logging
import secrets

import jwt
from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.generics import GenericAPIView
from rest_framework.response import Response

from .models import PasswordResetOTP
from .serializers import (
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    Userserializer,
)

logger = logging.getLogger(__name__)


class RegisterView(GenericAPIView):
    serializer_class = Userserializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            duplicate = 'already exists' in str(serializer.errors.get('username', '')).lower()
            return Response(
                serializer.errors,
                status=status.HTTP_409_CONFLICT if duplicate else status.HTTP_400_BAD_REQUEST,
            )
        try:
            with transaction.atomic():
                serializer.save()
        except IntegrityError:
            return Response(
                {'username': ['An account with this email already exists.']},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(
            {'detail': 'Account created. Please sign in.'},
            status=status.HTTP_201_CREATED,
        )


class LoginView(GenericAPIView):
    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        if not isinstance(username, str) or not isinstance(password, str) or not username or not password:
            return Response(
                {'detail': 'Email and password are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(username__iexact=username.strip()).first()
        if user is None or not user.check_password(password):
            return Response(
                {'detail': 'Invalid email or password.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        now = timezone.now()
        payload = {
            'username': user.username,
            'exp': now + timedelta(hours=1),
            'iat': now,
        }
        token = jwt.encode(payload, settings.JWT_SECRET, algorithm='HS256')
        return Response(token, status=status.HTTP_200_OK)


class Userview(GenericAPIView):
    def post(self, request):
        token = request.data.get('token')
        if not isinstance(token, str) or not token:
            return Response({'detail': 'Authentication required.'}, status=status.HTTP_401_UNAUTHORIZED)

        try:
            payload = jwt.decode(token, settings.JWT_SECRET, algorithms=['HS256'])
            username = payload.get('username')
        except jwt.InvalidTokenError:
            return Response({'detail': 'Your session has expired. Please sign in again.'}, status=status.HTTP_401_UNAUTHORIZED)

        user = User.objects.filter(username=username).first()
        if user is None:
            return Response({'detail': 'Your session is no longer valid. Please sign in again.'}, status=status.HTTP_401_UNAUTHORIZED)
        # Keep the existing one-item list response expected by the client screens.
        return Response(Userserializer([user], many=True).data, status=status.HTTP_200_OK)


class Logoutview(GenericAPIView):
    def post(self, request):
        # Tokens are stored by the client; logout removes them from local storage.
        return Response(status=status.HTTP_200_OK)


class PasswordResetRequestView(GenericAPIView):
    serializer_class = PasswordResetRequestSerializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].strip().lower()
        generic_response = {'detail': 'If an account exists for that email, a verification code has been sent.'}

        if not settings.EMAIL_HOST_USER or not settings.EMAIL_HOST_PASSWORD or not settings.DEFAULT_FROM_EMAIL:
            return Response(
                {'detail': 'Password reset email is not configured on the server.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        user = User.objects.filter(username__iexact=email, is_active=True).first()
        if user is None:
            return Response(generic_response, status=status.HTTP_200_OK)

        now = timezone.now()
        recent_codes = PasswordResetOTP.objects.filter(user=user, created_at__gte=now - timedelta(hours=1))
        if recent_codes.count() >= 5 or recent_codes.filter(created_at__gte=now - timedelta(minutes=1)).exists():
            return Response(generic_response, status=status.HTTP_200_OK)

        code = f'{secrets.randbelow(1_000_000):06d}'
        with transaction.atomic():
            PasswordResetOTP.objects.filter(user=user, used_at__isnull=True).update(used_at=now)
            otp = PasswordResetOTP.objects.create(
                user=user,
                code_hash=make_password(code),
                expires_at=now + timedelta(minutes=10),
            )

        try:
            email_context = {'otp': code}
            sent = send_mail(
                'Your WishiMart password reset code',
                render_to_string('authentication/emails/password_reset.txt', email_context),
                settings.DEFAULT_FROM_EMAIL,
                [user.username],
                fail_silently=False,
                html_message=render_to_string(
                    'authentication/emails/password_reset.html',
                    email_context,
                ),
            )
            if sent != 1:
                raise RuntimeError('Email backend did not accept the reset message')
        except Exception:
            otp.delete()
            logger.exception('Password reset email delivery failed')
            # Keep the response identical for existing and unknown accounts.
        return Response(generic_response, status=status.HTTP_200_OK)


class PasswordResetConfirmView(GenericAPIView):
    serializer_class = PasswordResetConfirmSerializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].strip().lower()
        code = serializer.validated_data['code']
        new_password = serializer.validated_data['new_password']
        invalid_code = {'detail': 'The verification code is invalid or expired.'}
        user = User.objects.filter(username__iexact=email, is_active=True).first()
        if user is None:
            return Response(invalid_code, status=status.HTTP_400_BAD_REQUEST)

        now = timezone.now()
        with transaction.atomic():
            otp = PasswordResetOTP.objects.select_for_update().filter(
                user=user,
                used_at__isnull=True,
            ).order_by('-created_at').first()
            if otp is None or otp.expires_at <= now or otp.attempts >= 5:
                return Response(invalid_code, status=status.HTTP_400_BAD_REQUEST)

            otp.attempts += 1
            if not check_password(code, otp.code_hash):
                otp.save(update_fields=['attempts'])
                return Response(invalid_code, status=status.HTTP_400_BAD_REQUEST)

            try:
                validate_password(new_password, user=user)
            except DjangoValidationError as error:
                otp.save(update_fields=['attempts'])
                return Response({'new_password': list(error.messages)}, status=status.HTTP_400_BAD_REQUEST)

            user.set_password(new_password)
            user.save(update_fields=['password'])
            otp.used_at = now
            otp.save(update_fields=['attempts', 'used_at'])
            PasswordResetOTP.objects.filter(user=user, used_at__isnull=True).exclude(pk=otp.pk).update(used_at=now)

        return Response({'detail': 'Password reset successfully. Please sign in.'}, status=status.HTTP_200_OK)
