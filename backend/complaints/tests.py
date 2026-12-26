from rest_framework.test import APITestCase

from accounts.models import User
from .models import Complaint


class ComplaintManagementTests(APITestCase):
    def setUp(self):
        self.student = self.make_user('Student')
        self.complaint = Complaint.objects.create(
            student=self.student, title='Fan', description='d', category='General')

    def make_user(self, role, **extra):
        return User.objects.create_user(
            f'{role}{len(extra)}@example.com', 'test-pass', name=role, department='CSE', role=role, **extra)

    def check_access(self, user, allowed):
        self.client.force_authenticate(user)
        self.assertEqual(len(self.client.get('/api/complaints/all/').data), 1 if allowed else 0)
        response = self.client.patch(
            f'/api/complaints/{self.complaint.id}/update/', {'status': 'Resolved', 'resolution': 'Fixed'}, format='json')
        self.assertEqual(response.status_code, 200 if allowed else 403)
        self.complaint.refresh_from_db()
        self.assertEqual(self.complaint.status, 'Resolved' if allowed else 'Pending')

    def test_admin_can_manage(self):
        self.check_access(self.make_user('Admin'), allowed=True)

    def test_grievance_officer_can_manage(self):
        self.check_access(self.make_user('Staff', is_grievance_officer=True), allowed=True)

    def test_other_users_cannot_manage(self):
        for user in (self.student, self.make_user('Staff')):
            with self.subTest(role=user.role):
                self.check_access(user, allowed=False)
