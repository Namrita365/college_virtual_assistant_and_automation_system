from rest_framework import serializers
from .models import User
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'name', 'email', 'roll_number', 'role', 'department', 'year', 'is_grievance_officer', 'created_at')
        read_only_fields = ('id', 'created_at', 'role') # Role is assigned explicitly

class RegisterStudentSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('name', 'email', 'password', 'roll_number', 'department', 'year')

    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            name=validated_data['name'],
            roll_number=validated_data.get('roll_number'),
            department=validated_data['department'],
            year=validated_data.get('year'),
            role='Student'
        )
        return user

class RegisterStaffSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('name', 'email', 'password', 'department')

    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            name=validated_data['name'],
            department=validated_data['department'],
            role='Staff'
        )
        return user

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        username_or_roll = attrs.get(self.username_field)
        from .models import User
        from rest_framework.exceptions import AuthenticationFailed

        if username_or_roll and '@' in username_or_roll:
            # Must be Staff or Admin logging in with email
            try:
                user_obj = User.objects.get(email=username_or_roll)
                if user_obj.role == 'Student':
                    raise AuthenticationFailed("Students must login using their Roll Number.", code='student_email_login_denied')
            except User.DoesNotExist:
                pass # Let super().validate handle the invalid email
        elif username_or_roll:
            # Must be Student logging in with roll number
            try:
                user_obj = User.objects.get(roll_number=username_or_roll, role='Student')
                attrs[self.username_field] = user_obj.email
            except User.DoesNotExist:
                raise AuthenticationFailed("Invalid Roll Number or you are not a Student.", code='invalid_roll_number')

        data = super().validate(attrs)
        # Add extra custom responses here
        data['user'] = {
            'id': self.user.id,
            'email': self.user.email,
            'name': self.user.name,
            'role': self.user.role,
            'roll_number': self.user.roll_number,
            'is_grievance_officer': self.user.is_grievance_officer,
        }
        return data

class AdminResetPasswordSerializer(serializers.Serializer):
    new_password = serializers.CharField(write_only=True)

    def validate_new_password(self, value):
        try:
            validate_password(value, self.context['user'])
        except DjangoValidationError as e:
            raise serializers.ValidationError(e.messages)
        return value

class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True)

    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Old password is not correct.")
        return value
