from rest_framework import serializers
from .models import Event, EventRegistration

class EventSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.name', read_only=True)
    registrations_count = serializers.SerializerMethodField()
    registration_closed = serializers.BooleanField(read_only=True)

    class Meta:
        model = Event
        fields = ('id', 'title', 'description', 'date', 'registration_deadline', 'registration_closed', 'location', 'google_form_link', 'target_department', 'target_year', 'created_by', 'created_by_name', 'created_at', 'registrations_count')
        read_only_fields = ('id', 'created_by', 'created_at')

    def validate(self, attrs):
        date = attrs.get('date', getattr(self.instance, 'date', None))
        deadline = attrs.get('registration_deadline', getattr(self.instance, 'registration_deadline', None))
        if deadline and date and deadline > date:
            raise serializers.ValidationError(
                {'registration_deadline': 'Registration deadline cannot be after the event starts.'}
            )
        return attrs

    def get_registrations_count(self, obj):
        return obj.registrations.count()

class EventRegistrationSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    event_title = serializers.CharField(source='event.title', read_only=True)

    class Meta:
        model = EventRegistration
        fields = ('id', 'event', 'event_title', 'student', 'student_name', 'registered_at')
        read_only_fields = ('id', 'event', 'student', 'registered_at')
