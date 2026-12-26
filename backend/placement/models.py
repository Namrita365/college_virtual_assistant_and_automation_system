from django.db import models
from django.utils import timezone
from accounts.models import User

# --- AI Interviewer ---
class InterviewSession(models.Model):
    TOTAL_QUESTIONS = 5

    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='interviews')
    role_selected = models.CharField(max_length=255)
    experience_level = models.CharField(max_length=100, default='Fresher')
    skills = models.TextField(blank=True, null=True)
    interview_mode = models.CharField(max_length=100, default='Mixed')
    difficulty_level = models.CharField(max_length=100, default='Moderate')
    total_score = models.FloatField(null=True, blank=True)
    overall_feedback = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.student.name} - {self.role_selected}"

class InterviewQuestion(models.Model):
    session = models.ForeignKey(InterviewSession, on_delete=models.CASCADE, related_name='questions')
    question_text = models.TextField()

class InterviewResponse(models.Model):
    question = models.OneToOneField(InterviewQuestion, on_delete=models.CASCADE, related_name='response')
    answer_text = models.TextField()
    score = models.FloatField(null=True, blank=True)
    feedback = models.TextField(null=True, blank=True)

# --- Placement Drives and Materials ---
class PlacementDrive(models.Model):
    company_name = models.CharField(max_length=255)
    role = models.CharField(max_length=255)
    package = models.CharField(max_length=100)
    eligibility = models.TextField()
    description = models.TextField()
    drive_date = models.DateField()
    registration_deadline = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def registration_closed(self):
        if self.registration_deadline:
            return timezone.now() >= self.registration_deadline
        # Without an explicit deadline, registration stays open through the drive date.
        return timezone.localdate() > self.drive_date

    def __str__(self):
        return f"{self.company_name} - {self.role}"

class PlacementMaterial(models.Model):
    company_name = models.CharField(max_length=255)
    role = models.CharField(max_length=255)
    description = models.TextField()
    pdf_or_link = models.CharField(max_length=500) # Can be a URL or a file path for simplicity
    created_at = models.DateTimeField(auto_now_add=True)

class Resume(models.Model):
    student = models.OneToOneField(User, on_delete=models.CASCADE, related_name='resume')
    pdf_file = models.FileField(upload_to='resumes/')
    extracted_text = models.TextField(blank=True, null=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

class Application(models.Model):
    STATUS_CHOICES = (
        ('Applied', 'Applied'),
        ('Shortlisted', 'Shortlisted'),
        ('Rejected', 'Rejected'),
    )
    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='applications')
    drive = models.ForeignKey(PlacementDrive, on_delete=models.CASCADE, related_name='applications')
    resume = models.ForeignKey(Resume, on_delete=models.SET_NULL, null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Applied')
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    education = models.TextField(blank=True, null=True)
    skills = models.TextField(blank=True, null=True)
    projects = models.TextField(blank=True, null=True)
    applied_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('student', 'drive')
