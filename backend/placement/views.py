from rest_framework import generics, status, views
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from django.shortcuts import get_object_or_404
from .models import (
    InterviewSession, InterviewQuestion, InterviewResponse,
    PlacementDrive, PlacementMaterial, Resume, Application
)
from .serializers import (
    PlacementDriveSerializer, PlacementMaterialSerializer,
    ResumeSerializer, ApplicationSerializer, ApplicationCreateSerializer,
    InterviewSessionSerializer, InterviewSubmitSerializer, InterviewQuestionSerializer
)
from .services import (
    extract_text_from_pdf,
    generate_conversational_question, generate_first_question, evaluate_interview_answer
)

from .skills import calculate_resume_match, extract_skills

# --- AI Interviewer Views ---
class StartInterviewView(views.APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        role_selected = request.data.get('role_selected')
        experience_level = request.data.get('experience_level', 'Student/Fresher')
        skills = request.data.get('skills', '')
        interview_mode = request.data.get('interview_mode', 'Mixed')
        difficulty_level = request.data.get('difficulty_level', 'Moderate')

        if not role_selected:
            return Response({"error": "role_selected is required"}, status=status.HTTP_400_BAD_REQUEST)

        # Create session
        session = InterviewSession.objects.create(
            student=request.user, 
            role_selected=role_selected,
            experience_level=experience_level,
            skills=skills,
            interview_mode=interview_mode,
            difficulty_level=difficulty_level
        )
        
        # Get resume for skills if any and not provided manually
        if not skills and hasattr(request.user, 'resume') and request.user.resume.extracted_text:
            # Only skill names: the raw resume text starts with personal contact details
            skills = ', '.join(extract_skills(request.user.resume.extracted_text))
            session.skills = skills # saving for future rounds
            session.save()
            
        first_q_text = generate_first_question(
            role=role_selected,
            experience_level=experience_level,
            skills=skills,
            interview_mode=interview_mode,
            difficulty_level=difficulty_level
        )
        
        InterviewQuestion.objects.create(session=session, question_text=first_q_text)

        serializer = InterviewSessionSerializer(session)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class SubmitInterviewAnswerView(views.APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = InterviewSubmitSerializer(data=request.data)
        if serializer.is_valid():
            q_id = serializer.validated_data['question_id']
            ans_text = serializer.validated_data['answer_text']
            
            question = get_object_or_404(InterviewQuestion, id=q_id, session__student=request.user)
            
            # Check if answer exists
            if hasattr(question, 'response'):
                return Response({"error": "Answer already submitted for this question"}, status=status.HTTP_400_BAD_REQUEST)
            
            # Evaluate using AI
            score, feedback = evaluate_interview_answer(question.question_text, ans_text)

            response_obj = InterviewResponse.objects.create(
                question=question,
                answer_text=ans_text,
                score=score,
                feedback=feedback
            )
            
            # Check progress
            session = question.session
            answered_questions_queryset = InterviewResponse.objects.filter(question__session=session).order_by('question__id')
            answered_count = answered_questions_queryset.count()
            total_planned = session.TOTAL_QUESTIONS
            
            if answered_count >= total_planned:
                all_scores = [r.score for r in answered_questions_queryset]
                session.total_score = sum(all_scores) / len(all_scores)
                session.overall_feedback = "Interview completed. Review individual question feedback."
                session.save()
                return Response({
                    "score": score,
                    "feedback": feedback,
                    "session_complete": True
                })
            else:
                # Generate next question dynamically using context
                questions_asked = []
                answer_history = []
                for idx, r in enumerate(answered_questions_queryset):
                    questions_asked.append(f"Q{idx+1}: {r.question.question_text}")
                    answer_history.append(f"A{idx+1}: {r.answer_text}")
                
                next_q_text = generate_conversational_question(
                    student_name=request.user.name or request.user.username,
                    role=session.role_selected,
                    experience_level=session.experience_level,
                    skills=session.skills or "",
                    interview_mode=session.interview_mode,
                    difficulty_level=session.difficulty_level,
                    questions_asked="\n".join(questions_asked),
                    answer_history="\n".join(answer_history),
                    current_question_number=answered_count + 1,
                    total_questions=total_planned
                )
                
                next_q = InterviewQuestion.objects.create(session=session, question_text=next_q_text)
                
                return Response({
                    "score": score,
                    "feedback": feedback,
                    "session_complete": False,
                    "next_question": InterviewQuestionSerializer(next_q).data
                })
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class InterviewHistoryView(generics.ListAPIView):
    serializer_class = InterviewSessionSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        # Skip interviews that were started but never answered
        return InterviewSession.objects.filter(
            student=self.request.user, questions__response__isnull=False
        ).distinct().order_by('-created_at')

# --- Drives and Materials Views ---
class PlacementDriveListCreateView(generics.ListCreateAPIView):
    queryset = PlacementDrive.objects.all().order_by('-drive_date')
    serializer_class = PlacementDriveSerializer
    permission_classes = (IsAuthenticated,)

    def perform_create(self, serializer):
        if self.request.user.role != 'Staff':
            self.permission_denied(self.request, message="Only staff can create drives.")
        serializer.save()

class PlacementMaterialListCreateView(generics.ListCreateAPIView):
    queryset = PlacementMaterial.objects.all().order_by('-created_at')
    serializer_class = PlacementMaterialSerializer
    permission_classes = (IsAuthenticated,)

    def perform_create(self, serializer):
        if self.request.user.role != 'Staff':
            self.permission_denied(self.request, message="Only staff can upload materials.")
        serializer.save()

# --- Resume and Application Views ---
class UploadResumeView(views.APIView):
    permission_classes = (IsAuthenticated,)
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request):
        file_obj = request.FILES.get('pdf_file')
        if not file_obj:
            return Response({"error": "pdf_file is required"}, status=status.HTTP_400_BAD_REQUEST)

        # Update or create resume safely respecting NOT NULL constraints
        resume, created = Resume.objects.get_or_create(
            student=request.user,
            defaults={'pdf_file': file_obj}
        )
        
        if not created:
            resume.pdf_file = file_obj
            resume.save()
        
        # Extract text directly after save
        text = extract_text_from_pdf(resume.pdf_file.path)
        resume.extracted_text = text
        resume.save()

        return Response(ResumeSerializer(resume).data, status=status.HTTP_201_CREATED)

class MatchResumeView(views.APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        drive_id = request.data.get('drive_id')
        if not drive_id:
            return Response({"error": "drive_id is required"}, status=status.HTTP_400_BAD_REQUEST)

        drive = get_object_or_404(PlacementDrive, id=drive_id)
        
        try:
            resume = request.user.resume
        except Resume.DoesNotExist:
            return Response({"error": "Upload a resume first"}, status=status.HTTP_400_BAD_REQUEST)

        job_desc = f"{drive.role} {drive.description} {drive.eligibility}"
        return Response(calculate_resume_match(resume.extracted_text, job_desc))

class CustomMatchResumeView(generics.GenericAPIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, *args, **kwargs):
        user = request.user
        job_description = request.data.get('job_description')

        if not job_description:
            return Response({"error": "External job description text is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            resume = user.resume
            if not resume.extracted_text:
                return Response({"error": "Could not extract text from your resume. Please re-upload it."}, status=status.HTTP_400_BAD_REQUEST)
        except Resume.DoesNotExist:
            return Response({"error": "Please upload a resume in your profile first."}, status=status.HTTP_400_BAD_REQUEST)

        return Response(calculate_resume_match(resume.extracted_text, job_description))

class ApplyDriveView(generics.CreateAPIView):
    serializer_class = ApplicationCreateSerializer
    permission_classes = (IsAuthenticated,)

    def perform_create(self, serializer):
        drive = serializer.validated_data['drive']
        if drive.registration_closed:
            raise ValidationError({"detail": "Registration for this drive is closed."})
        if Application.objects.filter(student=self.request.user, drive=drive).exists():
            raise ValidationError({"detail": "You have already applied to this drive."})

        try:
            resume = self.request.user.resume
        except Resume.DoesNotExist:
            resume = None
            
        serializer.save(student=self.request.user, resume=resume)

class MyApplicationView(generics.ListAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        return Application.objects.filter(student=self.request.user).order_by('-applied_at')
