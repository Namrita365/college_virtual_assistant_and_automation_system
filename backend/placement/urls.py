from django.urls import path
from .views import (
    StartInterviewView,
    SubmitInterviewAnswerView,
    InterviewHistoryView,
    PlacementDriveListCreateView,
    PlacementMaterialListCreateView,
    UploadResumeView,
    MatchResumeView,
    CustomMatchResumeView,
    ApplyDriveView,
    MyApplicationView
)

urlpatterns = [
    # AI Interviewer
    path('interview/start/', StartInterviewView.as_view(), name='start_interview'),
    path('interview/submit/', SubmitInterviewAnswerView.as_view(), name='submit_interview'),
    path('interview/history/', InterviewHistoryView.as_view(), name='interview_history'),
    
    # Drives
    path('drives/', PlacementDriveListCreateView.as_view(), name='drives_list_create'),
    path('drives/apply/', ApplyDriveView.as_view(), name='apply_drive'),
    path('drives/my-applications/', MyApplicationView.as_view(), name='my_applications'),
    
    # Resume & Match
    path('resume/upload/', UploadResumeView.as_view(), name='upload_resume'),
    path('resume/match/', MatchResumeView.as_view(), name='match_resume'),
    path('resume/custom-match/', CustomMatchResumeView.as_view(), name='custom_match_resume'),
    
    # Materials
    path('materials/', PlacementMaterialListCreateView.as_view(), name='materials_list_create'),
]
