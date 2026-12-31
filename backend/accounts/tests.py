from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken

User = get_user_model()


class AuthTests(APITestCase):
    def setUp(self):
        self.signup_url = reverse("signup")
        self.signin_url = reverse("signin")

    def test_signup_creates_user_with_hashed_password(self):
        response = self.client.post(
            self.signup_url,
            {"username": "alice", "password": "StrongPassword!123"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["username"], "alice")
        self.assertNotIn("password", response.data)

        user = User.objects.get(username="alice")
        self.assertNotEqual(user.password, "StrongPassword!123")
        self.assertTrue(user.check_password("StrongPassword!123"))

    def test_signup_rejects_weak_password(self):
        response = self.client.post(
            self.signup_url,
            {"username": "bob", "password": "123"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)
        self.assertFalse(User.objects.filter(username="bob").exists())

    def test_signup_rejects_duplicate_username(self):
        User.objects.create_user(username="alice", password="StrongPassword!123")
        response = self.client.post(
            self.signup_url,
            {"username": "alice", "password": "AnotherPassword!456"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", response.data)

    def test_signin_returns_tokens_and_60_minute_lifetime(self):
        User.objects.create_user(username="alice", password="StrongPassword!123")
        response = self.client.post(
            self.signin_url,
            {"username": "alice", "password": "StrongPassword!123"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

        token = AccessToken(response.data["access"])
        self.assertEqual(
            settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"], timedelta(minutes=60)
        )
        self.assertEqual(token["exp"] - token["iat"], 3600)

    def test_signin_rejects_wrong_password(self):
        User.objects.create_user(username="alice", password="StrongPassword!123")
        response = self.client.post(
            self.signin_url,
            {"username": "alice", "password": "WrongPassword!123"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_default_permission_is_is_authenticated(self):
        self.assertEqual(
            settings.REST_FRAMEWORK["DEFAULT_PERMISSION_CLASSES"],
            ["rest_framework.permissions.IsAuthenticated"],
        )
