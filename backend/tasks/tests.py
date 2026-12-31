from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Task

User = get_user_model()


class TaskAPITests(APITestCase):
    def setUp(self):
        self.user_a = User.objects.create_user(
            username="user_a", password="StrongPassword!123"
        )
        self.user_b = User.objects.create_user(
            username="user_b", password="StrongPassword!456"
        )
        self.list_url = reverse("task-list")

    def get_token(self, username, password):
        response = self.client.post(
            reverse("signin"),
            {"username": username, "password": password},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response.data["access"]

    def authenticate(self, username, password):
        token = self.get_token(username, password)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    def test_request_without_token_returns_401(self):
        task = Task.objects.create(owner=self.user_a, title="Secret task")
        detail_url = reverse("task-detail", args=[task.id])

        self.assertEqual(self.client.get(self.list_url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(
            self.client.post(self.list_url, {"title": "New"}, format="json").status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.assertEqual(self.client.get(detail_url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(
            self.client.patch(detail_url, {"title": "Edit"}, format="json").status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.assertEqual(self.client.delete(detail_url).status_code, status.HTTP_401_UNAUTHORIZED)

    def test_full_crud_and_no_pagination(self):
        self.authenticate("user_a", "StrongPassword!123")

        # Create
        create_resp = self.client.post(
            self.list_url,
            {
                "title": "Write report",
                "description": "Quarterly summary",
                "priority": "high",
                "owner": self.user_b.id,  # must be ignored
            },
            format="json",
        )
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        task_id = create_resp.data["id"]
        self.assertEqual(create_resp.data["priority"], "high")
        self.assertFalse(create_resp.data["completed"])
        self.assertNotIn("owner", create_resp.data)
        self.assertEqual(Task.objects.get(id=task_id).owner, self.user_a)

        # List (unpaginated array)
        list_resp = self.client.get(self.list_url)
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)
        self.assertIsInstance(list_resp.data, list)
        self.assertEqual(len(list_resp.data), 1)
        self.assertEqual(list_resp.data[0]["id"], task_id)

        # Retrieve
        detail_url = reverse("task-detail", args=[task_id])
        get_resp = self.client.get(detail_url)
        self.assertEqual(get_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(get_resp.data["title"], "Write report")

        # Update (PATCH)
        patch_resp = self.client.patch(
            detail_url,
            {"priority": "low", "completed": True, "owner": self.user_b.id},
            format="json",
        )
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_resp.data["priority"], "low")
        self.assertTrue(patch_resp.data["completed"])
        self.assertEqual(Task.objects.get(id=task_id).owner, self.user_a)

        # Update (PUT)
        put_resp = self.client.put(
            detail_url,
            {
                "title": "Write final report",
                "description": "Updated",
                "priority": "medium",
                "completed": False,
            },
            format="json",
        )
        self.assertEqual(put_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(put_resp.data["title"], "Write final report")
        self.assertEqual(put_resp.data["priority"], "medium")

        # Delete
        delete_resp = self.client.delete(detail_url)
        self.assertEqual(delete_resp.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Task.objects.filter(id=task_id).exists())

    def test_invalid_priority_returns_400(self):
        self.authenticate("user_a", "StrongPassword!123")
        response = self.client.post(
            self.list_url,
            {"title": "Bad priority", "priority": "urgent"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("priority", response.data)

    def test_user_b_cannot_access_user_a_tasks(self):
        task_a = Task.objects.create(
            owner=self.user_a, title="User A task", priority="high"
        )
        detail_url = reverse("task-detail", args=[task_a.id])

        self.authenticate("user_b", "StrongPassword!456")

        # Cannot see A's task in list
        list_resp = self.client.get(self.list_url)
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(list_resp.data, [])

        # Cannot retrieve, update, or delete A's task (404)
        self.assertEqual(self.client.get(detail_url).status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(
            self.client.patch(detail_url, {"title": "Hacked"}, format="json").status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.put(
                detail_url,
                {"title": "Hacked", "priority": "low"},
                format="json",
            ).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(self.client.delete(detail_url).status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Task.objects.filter(id=task_a.id, owner=self.user_a).exists())
