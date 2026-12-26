from django.http import FileResponse
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import CertificateRequest
from .serializers import CertificateRequestSerializer, CertificateActionSerializer
from .utils import generate_certificate_pdf
from django.utils import timezone
from datetime import timedelta

def auto_reject_expired_certificates():
    expiration_date = timezone.now() - timedelta(days=7)
    expired = CertificateRequest.objects.filter(status='Pending', created_at__lt=expiration_date)
    expired.update(
        status='Rejected',
        staff_remark='Request timed out. Please submit a new certificate application.'
    )

class ApplyCertificateView(generics.CreateAPIView):
    serializer_class = CertificateRequestSerializer
    permission_classes = (IsAuthenticated,)

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)

class MyCertificatesView(generics.ListAPIView):
    serializer_class = CertificateRequestSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        auto_reject_expired_certificates()
        return CertificateRequest.objects.filter(student=self.request.user).order_by('-created_at')

class AllCertificatesView(generics.ListAPIView):
    serializer_class = CertificateRequestSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        auto_reject_expired_certificates()
        user = self.request.user
        if user.role == 'Admin':
            return CertificateRequest.objects.all().order_by('-created_at')
        return CertificateRequest.objects.none()

class CertificateDownloadView(generics.GenericAPIView):
    """Build the PDF on request, so downloads need a login and no stored file."""
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        approved = CertificateRequest.objects.filter(status='Approved')
        if self.request.user.role == 'Admin':
            return approved
        return approved.filter(student=self.request.user)

    def get(self, request, *args, **kwargs):
        pdf = generate_certificate_pdf(self.get_object())
        return FileResponse(pdf, as_attachment=True, filename=pdf.name, content_type='application/pdf')

class CertificateActionView(generics.UpdateAPIView):
    queryset = CertificateRequest.objects.all()
    serializer_class = CertificateActionSerializer
    permission_classes = (IsAuthenticated,)

    def check_permissions(self, request):
        super().check_permissions(request)
        if request.user.role != 'Admin':
            self.permission_denied(request, message="Only admins can perform this action.")

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        action = kwargs.get('action') # 'approve' or 'reject'
        
        if instance.status != 'Pending':
            return Response({'error': 'Certificate already processed.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            remark = serializer.validated_data.get('remark', '').strip()
            
            if action == 'reject' and not remark:
                return Response({'error': 'You must provide a reason for rejecting the certificate.'}, status=status.HTTP_400_BAD_REQUEST)

            instance.staff_remark = remark
            
            if action == 'approve':
                instance.status = 'Approved'
                pdf_file = generate_certificate_pdf(instance)
                instance.generated_pdf.save(pdf_file.name, pdf_file, save=False)
            elif action == 'reject':
                instance.status = 'Rejected'
            else:
                return Response({'error': 'Invalid action.'}, status=status.HTTP_400_BAD_REQUEST)

            instance.save()
            return Response(CertificateRequestSerializer(instance).data)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
