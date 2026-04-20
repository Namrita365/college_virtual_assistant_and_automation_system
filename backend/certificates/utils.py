import os
from io import BytesIO
import datetime
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_JUSTIFY

from django.core.files.base import ContentFile

def generate_certificate_pdf(certificate_request):
    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    student = certificate_request.student
    student_name = student.name.upper()
    cert_type = certificate_request.type
    roll_number = student.roll_number if student.roll_number else "N/A"
    reason = getattr(certificate_request, 'reason', 'Scholarship')
    
    # Handle year conversion
    year_map = {1: 'I', 2: 'II', 3: 'III', 4: 'IV'}
    year_str = year_map.get(student.year, str(student.year))
    
    department_map = {
        'CSE': 'Computer Science & Engineering',
        'ECE': 'Electronics and Communication Engineering',
        'EEE': 'Electrical and Electronics Engineering',
        'MECH': 'Mechanical Engineering',
        'CIVIL': 'Civil Engineering',
        'IT': 'Information Technology'
    }
    dept_acronym = student.department.upper()
    dept_full = department_map.get(dept_acronym, student.department)

    current_year = datetime.datetime.now().year
    month = datetime.datetime.now().month
    if month < 6:
        academic_year = f"{current_year-1}-{str(current_year)[2:]}"
    else:
        academic_year = f"{current_year}-{str(current_year+1)[2:]}"

    # --- Logo ---
    app_dir = os.path.dirname(os.path.abspath(__file__))
    logo_path = os.path.join(app_dir, 'assets', 'logo.png')
    
    try:
        if os.path.exists(logo_path):
            # Draw logo at top left
            c.drawImage(logo_path, 30, height - 130, width=90, height=90, preserveAspectRatio=True, mask='auto')
    except Exception:
        pass

    # --- Header (As Requested) ---
    c.setFont("Helvetica-Bold", 16)
    c.setFillColorRGB(0.55, 0.1, 0.1) # Maroon
    c.drawCentredString(width / 2.0 + 30, height - 60, "POTTI SRIRAMULU CHALAVADI MALLIKARJUNA RAO")
    
    c.setFont("Helvetica", 14)
    c.setFillColorRGB(0.1, 0.1, 0.4) # Navy Blue
    c.drawCentredString(width / 2.0 + 30, height - 80, "COLLEGE OF ENGINEERING & TECHNOLOGY")
    
    c.setFont("Helvetica", 11)
    c.setFillColorRGB(0.1, 0.1, 0.1)
    c.drawCentredString(width / 2.0 + 30, height - 95, "(AUTONOMOUS)")
    
    c.setFont("Helvetica", 10)
    c.drawCentredString(width / 2.0 + 30, height - 110, "Sponsored by SKPVV Hindu High Schools Committee, Estd. L 1906")
    c.drawCentredString(width / 2.0 + 30, height - 125, "Approved by AICTE New Delhi | ISO 9001 : 2015 Certified")
    
    # Goldish Brown band at bottom of header
    c.setFillColorRGB(0.45, 0.28, 0.08) 
    c.rect(40, height - 150, width - 80, 16, fill=1, stroke=0)
    c.setFillColorRGB(1, 1, 1) # White text inside
    c.setFont("Helvetica", 10)
    c.drawCentredString(width / 2.0, height - 146, "Accredited by NAAC A++ | NBA | Permanently Affiliated to JNTU, Kakinada (CC - KT)")

    # --- Date ---
    date_str = certificate_request.created_at.strftime("%d/%m/%Y")
    c.setFillColorRGB(0, 0, 0)
    c.setFont("Helvetica", 13)
    c.drawString(width - 180, height - 220, f"Date: {date_str}")

    # --- Title ---
    c.setFont("Helvetica-Bold", 22)
    title = f"{cert_type} certificate" if cert_type == 'Bonafide' else f"{cert_type} Certificate"
    title_width = c.stringWidth(title, "Helvetica-Bold", 22)
    c.drawString((width - title_width)/2, height - 300, title)
    
    c.setLineWidth(1.5)
    c.line((width - title_width)/2, height - 304, (width + title_width)/2, height - 304)

    # --- Body Content ---
    c.setFont("Times-Roman", 16)
    
    # Start Y coordinate for the body paragraphs
    current_y = height - 350
    line_spacing = 38
    
    styles = getSampleStyleSheet()
    justify_style = ParagraphStyle(
        'Justified',
        parent=styles['Normal'],
        fontName='Times-Roman',
        fontSize=16,
        leading=32,
        alignment=TA_JUSTIFY,
    )
    
    if cert_type == 'Bonafide':
        para_text = (
            f"&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;"
            f"This is to certify that Ms./Mr. <b>{student_name}</b>, bearing roll number "
            f"<b>{roll_number}</b> is a bona-fide student of this institution studying "
            f"<b>{year_str}</b> year B.Tech, in <b>{dept_acronym}</b> ({dept_full}) "
            f"during the Academic year <b>{academic_year}</b>."
        )
        
        p = Paragraph(para_text, justify_style)
        avail_w = width - 120
        w, h = p.wrapOn(c, avail_w, height)
        
        y_pos = current_y - h
        p.drawOn(c, 60, y_pos)
        
        # Add a paragraph break below the block
        current_y = y_pos - (line_spacing * 1.5)
        
        c.drawString(90, current_y, "This certificate is issued on his/her request to submit for")
        current_y -= line_spacing
        
        # --- Draw the Inline Bold Reason Line ---
        x_pos = 60
        y_pos = current_y
        
        if reason in ["Scholarship", "Passport", "Job", "Higher Studies", "Bank Loan", "Bus Pass", "Internship"]:
            parts = ["Passport", "Job", "Higherstudies", "Scholarship", "BankLoan", "Bus pass", "Internship."]
            
            for index, part in enumerate(parts):
                clean_part = part.replace(".", "").lower()
                clean_reason = reason.replace(" ", "").lower()
                
                is_match = clean_reason in clean_part or clean_part in clean_reason
                    
                if is_match:
                    c.setFont("Times-Bold", 16)
                    c.drawString(x_pos, y_pos, part)
                    x_pos += c.stringWidth(part, "Times-Bold", 16)
                else:
                    c.setFont("Times-Roman", 16)
                    c.drawString(x_pos, y_pos, part)
                    x_pos += c.stringWidth(part, "Times-Roman", 16)
                
                if index < len(parts) - 1:
                    c.setFont("Times-Roman", 16)
                    c.drawString(x_pos, y_pos, "/")
                    x_pos += c.stringWidth("/", "Times-Roman", 16)
                    x_pos += 2
        else:
            c.setFont("Times-Roman", 16)
            c.drawString(x_pos, y_pos, "Specific Purpose: ")
            x_pos += c.stringWidth("Specific Purpose: ", "Times-Roman", 16)
            c.setFont("Times-Bold", 16)
            c.drawString(x_pos, y_pos, reason)
            
    else:
        c.drawString(90, current_y, f"This is to certify that {student_name} (Roll No: {roll_number})")
        current_y -= line_spacing
        c.drawString(60, current_y, f"is currently studying in the {dept_acronym} department.")

    # --- Signature Area (Removed as requested) ---
    # --- Footer ---
    c.setFont("Times-Italic", 11)
    c.setFillColorRGB(0.2, 0.2, 0.2)
    c.drawCentredString(width / 2.0, 50, "D.No.7-3-6/1, Raghava Reddy Street, Kothapet, VIJAYAWADA - 520 001. A.P.")
    c.drawCentredString(width / 2.0, 35, "Voice : 0866-242 3442 | e-mail : principal@pscmr.ac.in | Website : www.pscmr.ac.in")

    c.showPage()
    c.save()

    pdf_value = buffer.getvalue()
    buffer.close()
    
    filename = f"{student_name}_{cert_type}_{certificate_request.id}.pdf".replace(" ", "_")
    return ContentFile(pdf_value, name=filename)
