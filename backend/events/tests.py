from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import User
from .models import Event, EventRegistration


class RegistrationDeadlineTests(APITestCase):
    def setUp(self):
        self.now = timezone.now()
        self.staff = User.objects.create_user(
            'staff@example.com', 'test-pass', name='Staff', department='CSE', role='Staff')
        self.student = User.objects.create_user(
            'student@example.com', 'test-pass', name='Student', department='CSE', role='Student', year=1)
        self.client.force_authenticate(self.student)

    def make_event(self, date, deadline=None):
        return Event.objects.create(
            title='Event', description='d', location='Hall', created_by=self.staff,
            date=self.now + date, registration_deadline=deadline and self.now + deadline)

    def assert_registration(self, event, closed):
        listed = self.client.get('/api/events/').data[0]
        self.assertIs(listed['registration_closed'], closed)
        response = self.client.post(f'/api/events/{event.id}/register/')
        self.assertEqual(response.status_code, 400 if closed else 201)
        self.assertEqual(EventRegistration.objects.count(), 0 if closed else 1)
        if closed:
            self.assertEqual(response.data['detail'], 'Registration for this event is closed.')

    def test_open_before_deadline(self):
        self.assert_registration(self.make_event(timedelta(days=2), timedelta(days=1)), closed=False)

    def test_closed_after_deadline_even_if_event_is_upcoming(self):
        self.assert_registration(self.make_event(timedelta(days=2), timedelta(days=-1)), closed=True)

    def test_without_deadline_open_until_event_starts(self):
        self.assert_registration(self.make_event(timedelta(days=1)), closed=False)

    def test_without_deadline_closed_once_event_starts(self):
        self.assert_registration(self.make_event(timedelta(days=-1)), closed=True)

    def create_with_deadline(self, deadline):
        self.client.force_authenticate(self.staff)
        return self.client.post('/api/events/', {
            'title': 'E', 'description': 'd', 'location': 'Hall',
            'date': self.now + timedelta(days=2), 'registration_deadline': deadline,
        }, format='json')

    def test_staff_can_set_or_omit_deadline(self):
        self.assertEqual(self.create_with_deadline(self.now + timedelta(days=1)).status_code, 201)
        self.assertEqual(self.create_with_deadline(None).status_code, 201)

    def test_deadline_after_event_is_rejected(self):
        response = self.create_with_deadline(self.now + timedelta(days=3))
        self.assertEqual(response.status_code, 400)
        self.assertIn('registration_deadline', response.data)
