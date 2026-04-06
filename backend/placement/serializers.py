from rest_framework import serializers
from .models import InterviewSession, InterviewQuestion, InterviewResponse, PlacementDrive, PlacementMaterial, Resume, Application

class PlacementDriveSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlacementDrive
        fields = '__all__'

class PlacementMaterialSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlacementMaterial
        fields = '__all__'

class ResumeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resume
        fields = ('id', 'student', 'pdf_file', 'uploaded_at', 'extracted_text')
        read_only_fields = ('id', 'student', 'uploaded_at', 'extracted_text')

class ApplicationSerializer(serializers.ModelSerializer):
    drive_details = PlacementDriveSerializer(source='drive', read_only=True)
    student_name = serializers.CharField(source='student.name', read_only=True)

    class Meta:
        model = Application
        fields = ('id', 'student', 'student_name', 'drive', 'drive_details', 'status', 'applied_at')
        read_only_fields = ('id', 'student', 'status', 'applied_at')

class ApplicationCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Application
        fields = ('drive', 'phone_number', 'education', 'skills', 'projects')

class InterviewResponseSerializer(serializers.ModelSerializer):
    class Meta:
        model = InterviewResponse
        fields = ('id', 'question', 'answer_text', 'score', 'feedback')
        read_only_fields = ('score', 'feedback')

class InterviewQuestionSerializer(serializers.ModelSerializer):
    response = InterviewResponseSerializer(read_only=True)

    class Meta:
        model = InterviewQuestion
        fields = ('id', 'question_text', 'response')

class InterviewSessionSerializer(serializers.ModelSerializer):
    questions = InterviewQuestionSerializer(many=True, read_only=True)

    class Meta:
        model = InterviewSession
        fields = ('id', 'student', 'role_selected', 'total_score', 'overall_feedback', 'created_at', 'questions')
        read_only_fields = ('id', 'student', 'total_score', 'overall_feedback', 'created_at')

class InterviewSubmitSerializer(serializers.Serializer):
    question_id = serializers.IntegerField()
    answer_text = serializers.CharField()
