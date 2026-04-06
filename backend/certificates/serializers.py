from rest_framework import serializers
from .models import CertificateRequest

class CertificateRequestSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)

    class Meta:
        model = CertificateRequest
        fields = ('id', 'student', 'student_name', 'type', 'reason', 'status', 'staff_remark', 'generated_pdf', 'created_at')
        read_only_fields = ('id', 'student', 'status', 'staff_remark', 'generated_pdf', 'created_at')

class CertificateActionSerializer(serializers.Serializer):
    remark = serializers.CharField(required=False, allow_blank=True)
