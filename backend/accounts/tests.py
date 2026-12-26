from datetime import timedelta
from io import StringIO
from unittest.mock import patch

from django.core.management import call_command
from django.core.management.base import CommandError
from django.utils import timezone
from rest_framework.test import APITestCase

from complaints.models import Complaint
from events.models import Event
from .models import User


class AdminDashboardStatsTests(APITestCase):
    def test_counts_only_upcoming_events_and_unresolved_complaints(self):
        admin = User.objects.create_user(
            'admin@example.com', 'test-pass', name='Admin', department='Office', role='Admin')
        for days in (-1, 1, 2):
            Event.objects.create(title='E', description='d', location='Hall', created_by=admin,
                                 date=timezone.now() + timedelta(days=days))
        for status in ('Pending', 'In Progress', 'Resolved'):
            Complaint.objects.create(student=admin, title='C', description='d', category='General', status=status)
        self.client.force_authenticate(admin)
        stats = self.client.get('/api/auth/admin/stats/').data
        self.assertEqual(stats['upcoming_events'], 2)
        self.assertEqual(stats['active_complaints'], 2)


class AccountSecurityTests(APITestCase):
    def setUp(self):
        self.admin = self.make_user('Admin')
        self.staff = self.make_user('Staff')
        self.student = self.make_user('Student')

    def make_user(self, role):
        return User.objects.create_user(
            f'{role.lower()}@example.com', 'old-Test-pass-1', name=role, department='CSE', role=role)

    def test_only_admin_can_register_staff(self):
        data = {'name': 'New', 'email': 'new@example.com', 'password': 'Some-pass-123', 'department': 'CSE'}
        for user, expected in ((None, 401), (self.student, 403), (self.staff, 403), (self.admin, 201)):
            with self.subTest(user=user):
                self.client.force_authenticate(user)
                self.assertEqual(self.client.post('/api/auth/register/staff/', data).status_code, expected)
        self.assertEqual(User.objects.get(email='new@example.com').role, 'Staff')

    def test_passwords_are_hashed_and_never_returned(self):
        self.assertFalse(hasattr(self.student, 'raw_password'))
        self.assertNotIn('old-Test-pass-1', User.objects.values_list('password', flat=True))
        self.client.force_authenticate(self.admin)
        for url in ('/api/auth/admin/users/', '/api/auth/profile/'):
            self.assertNotIn('password', self.client.get(url).content.decode())

    def test_admin_can_reset_password(self):
        url = f'/api/auth/admin/users/{self.student.id}/reset-password/'
        for user, password, expected in (
            (None, 'New-pass-4821', 401), (self.student, 'New-pass-4821', 403), (self.staff, 'New-pass-4821', 403),
            (self.admin, '123', 400), (self.admin, 'New-pass-4821', 200),
        ):
            with self.subTest(user=user, password=password):
                self.client.force_authenticate(user)
                self.assertEqual(self.client.post(url, {'new_password': password}).status_code, expected)
                self.student.refresh_from_db()
                self.assertEqual(self.student.check_password('New-pass-4821'), expected == 200)

    def test_user_can_still_change_own_password(self):
        self.client.force_authenticate(self.student)
        response = self.client.put('/api/auth/change-password/', {
            'old_password': 'old-Test-pass-1', 'new_password': 'New-pass-4821'})
        self.assertEqual(response.status_code, 200)
        self.student.refresh_from_db()
        self.assertTrue(self.student.check_password('New-pass-4821'))


class SeedDemoTests(APITestCase):
    def test_demo_accounts_work_and_seeding_twice_adds_nothing(self):
        with patch.dict('os.environ', {'DEMO_PASSWORD': 'demo-Test-pass-1'}):
            call_command('seed_demo', stdout=StringIO())
            before = (User.objects.count(), Event.objects.count(), Complaint.objects.count())
            call_command('seed_demo', stdout=StringIO())
        self.assertEqual((User.objects.count(), Event.objects.count(), Complaint.objects.count()), before)
        self.assertFalse(User.objects.filter(is_superuser=True).exists())
        for login, role in (('DEMO001', 'Student'), ('demo.staff@example.com', 'Staff'), ('demo.admin@example.com', 'Admin')):
            with self.subTest(role=role):
                response = self.client.post('/api/auth/login/', {'email': login, 'password': 'demo-Test-pass-1'})
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.data['user']['role'], role)

    def test_missing_or_short_password_is_refused(self):
        for value in ('', 'short'):
            with self.subTest(value=value), patch.dict('os.environ', {'DEMO_PASSWORD': value}):
                with self.assertRaises(CommandError):
                    call_command('seed_demo', stdout=StringIO())
        self.assertEqual(User.objects.count(), 0)
