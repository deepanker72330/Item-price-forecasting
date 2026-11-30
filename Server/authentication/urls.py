from django.urls import path
from .views import (
    LoginView,
    Logoutview,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RegisterView,
    Userview,
)

urlpatterns = [
  path('register', RegisterView.as_view()),
  path('login', LoginView.as_view()),
  path('user', Userview.as_view() ),
  path('logout', Logoutview.as_view()),
  path('password-reset/request', PasswordResetRequestView.as_view()),
  path('password-reset/confirm', PasswordResetConfirmView.as_view()),
]
