from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    RegisterStudentView,
    RegisterStaffView,
    CustomTokenObtainPairView,
    UserProfileView,
    UserManagementView,
    UserDetailManagementView,
    AdminResetPasswordView,
    AdminDashboardStatsView,
    UserDashboardStatsView,
    ChangePasswordView
)

urlpatterns = [
    path('register/student/', RegisterStudentView.as_view(), name='register_student'),
    path('register/staff/', RegisterStaffView.as_view(), name='register_staff'),
    path('login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('profile/', UserProfileView.as_view(), name='user_profile'),
    path('admin/users/', UserManagementView.as_view(), name='admin_user_manage'),
    path('admin/users/<int:pk>/', UserDetailManagementView.as_view(), name='admin_user_detail'),
    path('admin/users/<int:pk>/reset-password/', AdminResetPasswordView.as_view(), name='admin_reset_password'),
    path('admin/stats/', AdminDashboardStatsView.as_view(), name='admin_stats'),
    path('dashboard/stats/', UserDashboardStatsView.as_view(), name='user_dashboard_stats'),
    path('change-password/', ChangePasswordView.as_view(), name='change_password'),
]
