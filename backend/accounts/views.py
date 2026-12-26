from django.utils import timezone
from rest_framework import generics, status, views
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from .serializers import RegisterStudentSerializer, RegisterStaffSerializer, UserSerializer, CustomTokenObtainPairSerializer, ChangePasswordSerializer, AdminResetPasswordSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from .permissions import IsAdminUser
from .models import User
from complaints.models import Complaint
from events.models import Event, EventRegistration
from certificates.models import CertificateRequest
import logging

class RegisterStudentView(generics.CreateAPIView):
    serializer_class = RegisterStudentSerializer
    permission_classes = (AllowAny,)

class RegisterStaffView(generics.CreateAPIView):
    serializer_class = RegisterStaffSerializer
    permission_classes = (IsAuthenticated, IsAdminUser)

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

class UserProfileView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        return self.request.user

class UserManagementView(generics.ListCreateAPIView):
    """Admin endpoint to list and create users."""
    serializer_class = UserSerializer
    permission_classes = (IsAuthenticated, IsAdminUser)
    queryset = User.objects.all()

    def create(self, request, *args, **kwargs):
        role = request.data.get('role', 'Student')
        if role == 'Staff':
            serializer = RegisterStaffSerializer(data=request.data)
        elif role == 'Admin':
            # Create a basic serializer or handle admin creation manually here if needed.
            # Simplified for now: just use RegisterStaffSerializer as base for Admin too since fields are similar
            serializer = RegisterStaffSerializer(data=request.data)
        else: # Student
            # Enforce year max 4 logic
            year = request.data.get('year')
            if year and int(year) > 4:
                return Response({"detail": "Year cannot exceed 4."}, status=status.HTTP_400_BAD_REQUEST)
            serializer = RegisterStudentSerializer(data=request.data)

        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        if role == 'Admin':
             user.role = 'Admin'
             user.is_staff = True
             user.is_superuser = True
             user.save()

        user_serializer = self.get_serializer(user)
        return Response(user_serializer.data, status=status.HTTP_201_CREATED)

class UserDetailManagementView(generics.RetrieveUpdateDestroyAPIView):
    """Admin endpoint to delete or update specific users."""
    serializer_class = UserSerializer
    permission_classes = (IsAuthenticated, IsAdminUser)
    queryset = User.objects.all()

class AdminResetPasswordView(generics.GenericAPIView):
    """Admin endpoint to set a new password for a user who forgot theirs."""
    serializer_class = AdminResetPasswordSerializer
    permission_classes = (IsAuthenticated, IsAdminUser)
    queryset = User.objects.all()

    def post(self, request, *args, **kwargs):
        user = self.get_object()
        serializer = AdminResetPasswordSerializer(data=request.data, context={'user': user})
        serializer.is_valid(raise_exception=True)
        user.set_password(serializer.validated_data['new_password'])
        user.save(update_fields=['password'])
        return Response({"detail": "Password reset successfully"})

class AdminDashboardStatsView(views.APIView):
    """Returns application-wide stats for the Admin Dashboard."""
    permission_classes = (IsAuthenticated, IsAdminUser)

    def get(self, request):
        total_students = User.objects.filter(role='Student').count()
        total_staff = User.objects.filter(role='Staff').count()
        active_complaints = Complaint.objects.exclude(status='Resolved').count()
        upcoming_events = Event.objects.filter(date__gte=timezone.now()).count()
        
        return Response({
            "total_students": total_students,
            "total_staff": total_staff,
            "active_complaints": active_complaints,
            "upcoming_events": upcoming_events
        })

class UserDashboardStatsView(views.APIView):
    """Returns application-wide stats for a specific User Dashboard."""
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        user = request.user
        
        if user.role == 'Student':
            pending_certificates = CertificateRequest.objects.filter(student=user, status='Pending').count()
            resolved_complaints = Complaint.objects.filter(student=user, status='Resolved').count()
            events_registered = EventRegistration.objects.filter(student=user).count()
            return Response({
                "pending_certificates": pending_certificates,
                "resolved_complaints": resolved_complaints,
                "events_registered": events_registered
            })
        else: # Staff or Admin views
            pending_certificates = CertificateRequest.objects.filter(status='Pending').count()
            resolved_complaints = Complaint.objects.filter(status='Resolved').count()
            events_registered = Event.objects.count() # Number of events created/available globally
            return Response({
                "pending_certificates": pending_certificates,
                "resolved_complaints": resolved_complaints,
                "events_registered": events_registered
            })

class ChangePasswordView(generics.UpdateAPIView):
    """An endpoint for changing password."""
    serializer_class = ChangePasswordSerializer
    model = User
    permission_classes = (IsAuthenticated,)

    def get_object(self, queryset=None):
        return self.request.user

    def update(self, request, *args, **kwargs):
        self.object = self.get_object()
        serializer = self.get_serializer(data=request.data)

        if serializer.is_valid():
            # Check old password
            if not self.object.check_password(serializer.validated_data.get("old_password")):
                return Response({"old_password": ["Wrong password."]}, status=status.HTTP_400_BAD_REQUEST)
            # set_password also hashes the password that the user will get
            self.object.set_password(serializer.validated_data.get("new_password"))
            self.object.save()
            return Response({"detail": "Password updated successfully"}, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
