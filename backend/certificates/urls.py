from django.urls import path
from .views import (
    ApplyCertificateView,
    MyCertificatesView,
    AllCertificatesView,
    CertificateActionView,
    CertificateDownloadView
)

urlpatterns = [
    path('apply/', ApplyCertificateView.as_view(), name='apply_certificate'),
    path('my/', MyCertificatesView.as_view(), name='my_certificates'),
    path('all/', AllCertificatesView.as_view(), name='all_certificates'),
    path('<int:pk>/download/', CertificateDownloadView.as_view(), name='download_certificate'),
    path('<int:pk>/<str:action>/', CertificateActionView.as_view(), name='certificate_action'),
]
