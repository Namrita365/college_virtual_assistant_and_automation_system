from django.urls import path
from .views import (
    ComplaintCreateView,
    MyComplaintsView,
    AllComplaintsView,
    ComplaintUpdateView
)

urlpatterns = [
    path('', ComplaintCreateView.as_view(), name='create_complaint'),
    path('my/', MyComplaintsView.as_view(), name='my_complaints'),
    path('all/', AllComplaintsView.as_view(), name='all_complaints'),
    path('<int:pk>/update/', ComplaintUpdateView.as_view(), name='update_complaint'),
]
