from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Event, EventRegistration
from .serializers import EventSerializer, EventRegistrationSerializer
from django.shortcuts import get_object_or_404

class EventListCreateView(generics.ListCreateAPIView):
    serializer_class = EventSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        user = self.request.user
        qs = Event.objects.all().order_by('-date')
        if user.role == 'Student':
            from django.db.models import Q
            # Filter by department
            qs = qs.filter(Q(target_department='All') | Q(target_department=user.department))
            # Filter by year if applicable
            if user.year:
                qs = qs.filter(Q(target_year='All') | Q(target_year=str(user.year)))
        return qs

    def perform_create(self, serializer):
        if self.request.user.role != 'Staff':
            self.permission_denied(self.request, message="Only staff can create events.")
        serializer.save(created_by=self.request.user)

class EventDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Event.objects.all()
    serializer_class = EventSerializer
    permission_classes = (IsAuthenticated,)

    def check_permissions(self, request):
        super().check_permissions(request)
        if request.method in ['PUT', 'PATCH', 'DELETE'] and request.user.role != 'Staff':
            self.permission_denied(request, message="Only staff can modify events.")

class RegisterEventView(generics.CreateAPIView):
    serializer_class = EventRegistrationSerializer
    permission_classes = (IsAuthenticated,)

    def perform_create(self, serializer):
        event_id = self.kwargs.get('pk')
        event = get_object_or_404(Event, id=event_id)
        
        if event.registration_closed:
            raise ValidationError({"detail": "Registration for this event is closed."})

        # Check if already registered
        if EventRegistration.objects.filter(event=event, student=self.request.user).exists():
           raise ValidationError({"detail": "You are already registered for this event."})
           
        serializer.save(student=self.request.user, event=event)
