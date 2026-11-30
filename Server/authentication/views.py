from datetime import timedelta

import jwt
from django.conf import settings
from django.contrib.auth.models import User
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.generics import GenericAPIView
from rest_framework.response import Response

from .serializers import Userserializer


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
