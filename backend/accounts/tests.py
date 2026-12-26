from datetime import timedelta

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
