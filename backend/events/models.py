from django.db import models
from django.utils import timezone
from accounts.models import User

class Event(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField()
    date = models.DateTimeField()
    registration_deadline = models.DateTimeField(blank=True, null=True)
    location = models.CharField(max_length=255)
    google_form_link = models.URLField(max_length=500, blank=True, null=True)
    target_department = models.CharField(max_length=100, default='All')
    target_year = models.CharField(max_length=10, default='All')
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_events')
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def registration_closed(self):
        # Without an explicit deadline, registration closes when the event starts.
        return timezone.now() >= (self.registration_deadline or self.date)

    def __str__(self):
        return self.title

class EventRegistration(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='registrations')
    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='event_registrations')
    registered_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('event', 'student')

    def __str__(self):
        return f"{self.student.name} - {self.event.title}"
