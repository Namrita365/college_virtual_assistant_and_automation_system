from django.utils import timezone
from rest_framework import serializers
from .models import InterviewSession, InterviewQuestion, InterviewResponse, PlacementDrive, PlacementMaterial, Resume, Application

class PlacementDriveSerializer(serializers.ModelSerializer):
    registration_closed = serializers.BooleanField(read_only=True)

    class Meta:
        model = PlacementDrive
        fields = '__all__'

    def validate(self, attrs):
        drive_date = attrs.get('drive_date', getattr(self.instance, 'drive_date', None))
        deadline = attrs.get('registration_deadline', getattr(self.instance, 'registration_deadline', None))
        if deadline and drive_date and timezone.localdate(deadline) > drive_date:
            raise serializers.ValidationError(
                {'registration_deadline': 'Registration deadline cannot be after the drive date.'}
            )
        return attrs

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
    total_questions = serializers.ReadOnlyField(source='TOTAL_QUESTIONS')

    class Meta:
        model = InterviewSession
        fields = ('id', 'student', 'role_selected', 'total_score', 'overall_feedback', 'created_at', 'total_questions', 'questions')
        read_only_fields = ('id', 'student', 'total_score', 'overall_feedback', 'created_at')

class InterviewSubmitSerializer(serializers.Serializer):
    question_id = serializers.IntegerField()
    answer_text = serializers.CharField()
