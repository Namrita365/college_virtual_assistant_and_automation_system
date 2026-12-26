from datetime import timedelta
from unittest.mock import patch

from django.test import SimpleTestCase
from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import User
from .models import Application, InterviewSession, PlacementDrive, Resume
from .skills import calculate_resume_match, extract_skills


class DriveRegistrationDeadlineTests(APITestCase):
    def setUp(self):
        self.now = timezone.now()
        self.student = User.objects.create_user(
            'student@example.com', 'test-pass', name='Student', department='CSE', role='Student', year=4)
        self.client.force_authenticate(self.student)

    def make_drive(self, days, deadline=None):
        return PlacementDrive.objects.create(
            company_name='Co', role='Dev', package='1', eligibility='e', description='d',
            drive_date=timezone.localdate() + timedelta(days=days),
            registration_deadline=deadline and self.now + deadline)

    def apply(self, drive):
        return self.client.post('/api/placement/drives/apply/', {'drive': drive.id}, format='json')

    def assert_registration(self, drive, closed):
        listed = self.client.get('/api/placement/drives/').data[0]
        self.assertIs(listed['registration_closed'], closed)
        response = self.apply(drive)
        self.assertEqual(response.status_code, 400 if closed else 201)
        self.assertEqual(Application.objects.count(), 0 if closed else 1)
        if closed:
            self.assertEqual(response.data['detail'], 'Registration for this drive is closed.')

    def test_open_before_deadline(self):
        self.assert_registration(self.make_drive(2, timedelta(days=1)), closed=False)

    def test_closed_after_deadline_even_if_drive_is_upcoming(self):
        self.assert_registration(self.make_drive(2, timedelta(days=-1)), closed=True)

    def test_without_deadline_open_on_drive_date(self):
        self.assert_registration(self.make_drive(0), closed=False)

    def test_without_deadline_closed_after_drive_date(self):
        self.assert_registration(self.make_drive(-1), closed=True)

    def test_duplicate_application_is_rejected(self):
        drive = self.make_drive(2)
        self.assertEqual(self.apply(drive).status_code, 201)
        response = self.apply(drive)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['detail'], 'You have already applied to this drive.')

    def test_staff_deadline_validation(self):
        self.client.force_authenticate(User.objects.create_user(
            'staff@example.com', 'test-pass', name='Staff', department='CSE', role='Staff'))
        for deadline, expected in ((None, 201), (1, 201), (3, 400)):
            with self.subTest(deadline=deadline):
                response = self.client.post('/api/placement/drives/', {
                    'company_name': 'Co', 'role': 'Dev', 'package': '1', 'eligibility': 'e', 'description': 'd',
                    'drive_date': timezone.localdate() + timedelta(days=2),
                    'registration_deadline': deadline and self.now + timedelta(days=deadline),
                }, format='json')
                self.assertEqual(response.status_code, expected)


class SkillMatchTests(SimpleTestCase):
    def test_extract_skills(self):
        cases = {
            'JavaScript developer': ['JavaScript'],
            'Java, JavaScript.': ['Java', 'JavaScript'],
            'C, C++ and C#': ['C++', 'C#', 'C'],
            'C/C++': ['C++', 'C'],
            'C++17, Python3, HTML5, CSS3': ['Python', 'C++', 'HTML', 'CSS'],
            'MySQL and NoSQL': ['MySQL', 'NoSQL'],
            'ReactJS, NodeJS, Express.js, golang, sklearn': ['Go', 'React', 'Node.js', 'Express', 'Scikit-learn'],
            'Spring Boot and .NET': ['Spring', '.NET'],
            'Machine\nLearning, REST APIs, CI/CD': ['REST API', 'CI/CD', 'Machine Learning'],
            'Go, AI.': ['Go', 'AI'],
            'email us, go ahead and express interest in AI-powered tools; C.G.P.A 8': [],
            'Go-to-market in a digital company': [],
            '': [],
            None: [],
        }
        for text, expected in cases.items():
            with self.subTest(text=text):
                self.assertEqual(extract_skills(text), expected)

    def test_every_skill_is_detected_by_name_and_alias(self):
        from .skills import SKILLS
        for name, aliases in SKILLS.items():
            for term in (name, *aliases):
                with self.subTest(term=term):
                    self.assertIn(name, extract_skills(f'Knows {term}, and more'))

    def test_score_is_share_of_job_skills(self):
        self.assertEqual(
            calculate_resume_match('Python, Django, Figma', 'Needs Python, Django and AWS'),
            {'match_percentage': 67, 'matched_skills': ['Python', 'Django'], 'missing_skills': ['AWS']})

    def test_score_bounds_and_no_skills(self):
        self.assertEqual(calculate_resume_match('Python', 'Python')['match_percentage'], 100)
        self.assertEqual(calculate_resume_match('', 'Python')['match_percentage'], 0)
        self.assertIsNone(calculate_resume_match('Python', 'A friendly person')['match_percentage'])


class ResumeMatchApiTests(APITestCase):
    def test_both_match_endpoints(self):
        student = User.objects.create_user(
            'student@example.com', 'test-pass', name='Student', department='CSE', role='Student', year=4)
        Resume.objects.create(student=student, pdf_file='resumes/test.pdf', extracted_text='Python developer')
        drive = PlacementDrive.objects.create(
            company_name='Co', role='Python Developer', package='1', eligibility='Knows AWS', description='d',
            drive_date=timezone.localdate())
        self.client.force_authenticate(student)
        expected = {'match_percentage': 50, 'matched_skills': ['Python'], 'missing_skills': ['AWS']}
        for url, data in (
            ('/api/placement/resume/match/', {'drive_id': drive.id}),
            ('/api/placement/resume/custom-match/', {'job_description': 'Python and AWS'}),
        ):
            with self.subTest(url=url):
                response = self.client.post(url, data, format='json')
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.data, expected)


class InterviewTests(APITestCase):
    def setUp(self):
        # Force the preset questions and scoring so tests never call OpenAI.
        openai = patch('placement.services.openai').start()
        openai.chat.completions.create.side_effect = RuntimeError('offline')
        self.addCleanup(patch.stopall)
        self.student = User.objects.create_user(
            'student@example.com', 'test-pass', name='Student', department='CSE', role='Student', year=4)
        self.client.force_authenticate(self.student)

    def start(self, **extra):
        return self.client.post('/api/placement/interview/start/', {
            'role_selected': 'Developer', 'interview_mode': 'Technical', **extra}, format='json').data

    def add_resume(self, text):
        Resume.objects.create(student=self.student, pdf_file='resumes/test.pdf', extracted_text=text)

    def answer(self, question):
        return self.client.post('/api/placement/interview/submit/', {
            'question_id': question['id'], 'answer_text': 'An answer'}, format='json').data

    def test_full_interview_uses_resume_skills_not_contact_details(self):
        self.add_resume('Test Person linkedin.com/in/test-person ' + 'x ' * 150 + 'React, JavaScript')
        session = self.start()
        self.assertEqual(session['total_questions'], 5)
        self.assertEqual(InterviewSession.objects.get().skills, 'JavaScript, React')
        question, asked = session['questions'][0], []
        for number in range(1, 6):
            asked.append(question['question_text'])
            result = self.answer(question)
            self.assertIs(result['session_complete'], number == 5)
            question = result.get('next_question')
        self.assertIn('What is your experience with JavaScript, React?', asked)
        self.assertNotIn('linkedin', ' '.join(asked).lower())

    def test_resume_without_known_skills_and_typed_skills(self):
        self.add_resume('Test Person')
        self.start()
        self.assertFalse(InterviewSession.objects.latest('id').skills)
        self.start(skills='Vue')
        self.assertEqual(InterviewSession.objects.latest('id').skills, 'Vue')

    def test_history_hides_unanswered_interviews_without_duplicates(self):
        self.start()
        session = self.start()
        follow_up = self.answer(session['questions'][0])['next_question']
        self.answer(follow_up)
        history = self.client.get('/api/placement/interview/history/').data
        self.assertEqual([item['id'] for item in history], [session['id']])
        self.assertEqual(InterviewSession.objects.count(), 2)
