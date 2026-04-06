from rest_framework import serializers
from .models import Complaint

class ComplaintSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)

    class Meta:
        model = Complaint
        fields = ('id', 'student', 'student_name', 'title', 'description', 'category', 'status', 'resolution', 'created_at')
        read_only_fields = ('id', 'student', 'status', 'resolution', 'created_at')

class ComplaintUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Complaint
        fields = ('status', 'resolution')
