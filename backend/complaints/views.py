from rest_framework import generics, filters
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from .models import Complaint
from .serializers import ComplaintSerializer, ComplaintUpdateSerializer

class ComplaintCreateView(generics.CreateAPIView):
    serializer_class = ComplaintSerializer
    permission_classes = (IsAuthenticated,)

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)

class MyComplaintsView(generics.ListAPIView):
    serializer_class = ComplaintSerializer
    permission_classes = (IsAuthenticated,)
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['status']
    search_fields = ['title', 'category']

    def get_queryset(self):
        return Complaint.objects.filter(student=self.request.user)

class AllComplaintsView(generics.ListAPIView):
    serializer_class = ComplaintSerializer
    permission_classes = (IsAuthenticated,)
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['status']
    search_fields = ['title', 'category', 'student__name']

    def get_queryset(self):
        user = self.request.user
        if user.role == 'Admin':
            return Complaint.objects.all()
        elif user.role == 'Staff' and getattr(user, 'is_grievance_officer', False):
            return Complaint.objects.filter(student__role='Student')
        return Complaint.objects.none()

class ComplaintUpdateView(generics.UpdateAPIView):
    queryset = Complaint.objects.all()
    serializer_class = ComplaintUpdateSerializer
    permission_classes = (IsAuthenticated,)

    def check_permissions(self, request):
        super().check_permissions(request)
        if request.user.role == 'Admin':
            return
        if request.user.role != 'Staff' or not getattr(request.user, 'is_grievance_officer', False):
            self.permission_denied(request, message="Only Grievance Officers and Admins can update complaints.")
