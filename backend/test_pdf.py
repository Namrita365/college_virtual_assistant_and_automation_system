import os
import django
import sys

sys.path.append(r'd:\Antigravity_proj\college_va\backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'college_va.settings')
django.setup()

from certificates.utils import generate_certificate_pdf
from accounts.models import User
from certificates.models import CertificateRequest

class DummyStudent:
    name = "Namrita Nayak"
    roll_number = "22KT1A0576"
    year = 1
    department = "CSE"

class DummyRequest:
    id = 999
    student = DummyStudent()
    type = "Bonafide"
    
    class _created_at:
        def strftime(self, format_str):
            return "24/12/2022"
    created_at = _created_at()

try:
    pdf_file = generate_certificate_pdf(DummyRequest())
    with open(r'd:\Antigravity_proj\college_va\backend\test_cert.pdf', 'wb') as f:
        f.write(pdf_file.read())
    print("Test PDF successfully generated at test_cert.pdf!")
except Exception as e:
    import traceback
    traceback.print_exc()
