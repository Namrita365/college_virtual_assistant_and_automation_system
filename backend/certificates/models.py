from django.db import models
from accounts.models import User

class CertificateRequest(models.Model):
    TYPE_CHOICES = (
        ('Bonafide', 'Bonafide'),
        ('Study', 'Study'),
    )
    STATUS_CHOICES = (
        ('Pending', 'Pending'),
        ('Approved', 'Approved'),
        ('Rejected', 'Rejected'),
    )

    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='certificates')
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    reason = models.CharField(max_length=100, default='General Purpose')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Pending')
    staff_remark = models.TextField(blank=True, null=True)
    generated_pdf = models.FileField(upload_to='certificates/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.student.name} - {self.type} - {self.status}"
