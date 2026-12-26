import os
from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from certificates.models import CertificateRequest
from complaints.models import Complaint
from events.models import Event
from placement.models import PlacementDrive, PlacementMaterial, Resume


class Command(BaseCommand):
    help = 'Create or refresh demo accounts and made-up sample data. Password comes from DEMO_PASSWORD.'

    @transaction.atomic
    def handle(self, *args, **options):
        password = os.environ.get('DEMO_PASSWORD', '')
        if len(password) < 10:
            raise CommandError('Set DEMO_PASSWORD to at least 10 characters.')

        student = self.user(password, 'demo.student@example.com', 'Demo Student', 'Student', roll_number='DEMO001', year=4)
        staff = self.user(password, 'demo.staff@example.com', 'Demo Staff', 'Staff', is_grievance_officer=True)
        self.user(password, 'demo.admin@example.com', 'Demo Admin', 'Admin')

        now = timezone.now()
        for title, days, deadline in (('Tech Fest', 45, 40), ('Coding Workshop', 60, None), ('Freshers Day', -10, None)):
            Event.objects.update_or_create(title=title, created_by=staff, defaults={
                'description': f'Sample event: {title}.', 'location': 'Main Auditorium',
                'date': now + timedelta(days=days),
                'registration_deadline': now + timedelta(days=deadline) if deadline else None,
            })

        for company, role, days, skills in (
            ('Example Tech', 'Frontend Developer', 50, 'React, JavaScript, HTML, CSS and Git'),
            ('Sample Analytics', 'Data Analyst', 55, 'Python, SQL, Pandas and Power BI'),
            ('Demo Systems', 'Java Developer', -5, 'Java, Spring Boot and MySQL'),
        ):
            PlacementDrive.objects.update_or_create(company_name=company, role=role, defaults={
                'package': '6 LPA', 'eligibility': 'B.Tech, any branch',
                'description': f'Sample drive. Skills needed: {skills}.',
                'drive_date': timezone.localdate() + timedelta(days=days),
            })
        PlacementMaterial.objects.get_or_create(company_name='Example Tech', role='Frontend Developer', defaults={
            'description': 'React documentation', 'pdf_or_link': 'https://react.dev/learn'})

        # Matching only reads the extracted text, so the sample needs no real file.
        Resume.objects.get_or_create(student=student, defaults={
            'pdf_file': 'resumes/demo.pdf',
            'extracted_text': 'Demo Student. Skills: React, JavaScript, HTML, Python, SQL, Git'})
        Complaint.objects.get_or_create(student=student, title='Projector not working', defaults={
            'description': 'The projector in room 12 does not turn on.', 'category': 'Academic'})
        CertificateRequest.objects.get_or_create(student=student, type='Bonafide', defaults={
            'reason': 'Internship', 'status': 'Approved'})

        self.stdout.write(self.style.SUCCESS('Demo accounts and sample data are ready.'))

    def user(self, password, email, name, role, **extra):
        user, _ = User.objects.update_or_create(email=email, defaults={
            'name': name, 'role': role, 'department': 'CSE', 'is_active': True, **extra})
        user.set_password(password)
        user.save(update_fields=['password'])
        return user
