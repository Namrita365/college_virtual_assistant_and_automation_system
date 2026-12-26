from rest_framework.test import APITestCase

from accounts.models import User
from .models import CertificateRequest


class CertificateDownloadTests(APITestCase):
    def make_user(self, email, role='Student'):
        return User.objects.create_user(
            email, 'test-pass', name='Test', department='CSE', role=role, year=4 if role == 'Student' else None)

    def test_download_access(self):
        owner = self.make_user('owner@example.com')
        cert = CertificateRequest.objects.create(student=owner, type='Bonafide', status='Approved')
        url = f'/api/certificates/{cert.id}/download/'
        for user, expected in (
            (None, 401), (self.make_user('other@example.com'), 404), (self.make_user('staff@example.com', 'Staff'), 404),
            (owner, 200), (self.make_user('admin@example.com', 'Admin'), 200),
        ):
            with self.subTest(user=user):
                self.client.force_authenticate(user)
                response = self.client.get(url)
                self.assertEqual(response.status_code, expected)
                if expected == 200:
                    self.assertTrue(b''.join(response.streaming_content).startswith(b'%PDF'))

    def test_pending_certificate_cannot_be_downloaded(self):
        owner = self.make_user('owner@example.com')
        cert = CertificateRequest.objects.create(student=owner, type='Study')
        self.client.force_authenticate(owner)
        self.assertEqual(self.client.get(f'/api/certificates/{cert.id}/download/').status_code, 404)
