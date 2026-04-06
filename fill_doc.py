import win32com.client
import os

src_file = os.path.abspath(r'd:\Antigravity_proj\college_va\Sample_Final_Project_Format.doc')
out_file = os.path.abspath(r'd:\Antigravity_proj\college_va\Filled_Project_Format.doc')

ABSTRACT_TEXT = """The College Virtual Assistant and Automation System is an integrated, unified portal designed to streamline academic and administrative workflows. Existing collegiate platforms are often fragmented, forcing students, staff, and administrators to use multiple disparate systems for daily operations such as event registration, complaint resolution, and certificate requests. By consolidating these features into a single responsive web application featuring Role-Based Access Control, this system guarantees seamless communication between students and the administration.

This project employs a robust modern tech stack—React.js for an interactive UI, Tailwind CSS for styling, and Django Rest Framework (DRF) as the robust backend. The methodology revolves around a component-based Agile development cycle, emphasizing intuitive user experience (UX) and secure API endpoints. Essential features include structured grievance tracking, an automated pipeline for generating and approving certificates, real-time campus event scheduling, and a bespoke resume evaluator module to assist with placement prep. The adoption of this digital assistant will significantly reduce manual administrative overhead, improving resolution timelines and promoting a transparent academic environment."""

# Replace dictionary
REPLACEMENTS = [
    ("PROJECT TITLE", "COLLEGE VIRTUAL ASSISTANT AND AUTOMATION SYSTEM"),
    ("<<<Project Title>>>", "COLLEGE VIRTUAL ASSISTANT AND AUTOMATION SYSTEM"),
    
    # Title Page Names
    ("NAME (ROLL NUMBER)^pNAME (ROLL NUMBER)^pNAME (ROLL NUMBER)^pNAME (ROLL NUMBER)", "Namrita Nayak (22KT1A0576)^pRameswaram Harshini (22KT1A0583)^pBoyina Jahnavi (22KT1A0569)^pTamtam Harshitha (22KT1A0588)"),
    ("NAME (ROLL NUMBER)\rNAME (ROLL NUMBER)\rNAME (ROLL NUMBER)\rNAME (ROLL NUMBER)", "Namrita Nayak (22KT1A0576)\rRameswaram Harshini (22KT1A0583)\rBoyina Jahnavi (22KT1A0569)\rTamtam Harshitha (22KT1A0588)"),
    ("NAME (ROLL NUMBER)\nNAME (ROLL NUMBER)\nNAME (ROLL NUMBER)\nNAME (ROLL NUMBER)", "Namrita Nayak (22KT1A0576)\nRameswaram Harshini (22KT1A0583)\nBoyina Jahnavi (22KT1A0569)\nTamtam Harshitha (22KT1A0588)"),
    
    # In case there's only one placeholder instance
    ("NAME (ROLL NUMBER)", "Namrita Nayak (22KT1A0576)"), # Failsafe
    
    # Certificate Page Names
    ("Name (Roll Number),Name (Roll Number), Name   (Roll Number), Name (Roll Number)", "Namrita Nayak (22KT1A0576), Rameswaram Harshini (22KT1A0583), Boyina Jahnavi (22KT1A0569), Tamtam Harshitha (22KT1A0588)"),
    
    # Guides and Faculty
    ("FACULTY NAME", "Dr Durga Prasad"),
    ("Designation", "Professor & Head of CSE Dept"),
    ("Guide Name", "Dr Durga Prasad"),
    
    # Project Associates listed
    ("Name1 (Roll No1)", "Namrita Nayak (22KT1A0576)^pRameswaram Harshini (22KT1A0583)^pBoyina Jahnavi (22KT1A0569)^pTamtam Harshitha (22KT1A0588)"),
    
    # Abstract
    ("One or Two paragraphs about the project along with the methodology", ABSTRACT_TEXT),
]

word = win32com.client.Dispatch('Word.Application')
word.Visible = False

try:
    doc = word.Documents.Open(src_file)
    
    for old_text, new_text in REPLACEMENTS:
        word.Selection.HomeKey(Unit=6)
        find = word.Selection.Find
        find.Text = old_text
        find.Wrap = 1 # wdFindContinue
        # We loop through and manually replace by selecting, avoiding 255 length limits
        while find.Execute():
            word.Selection.Text = new_text.replace("^p", "\r")
            
    doc.SaveAs(out_file)
    print("Document successfully generated at:", out_file)
finally:
    doc.Close()
    word.Quit()
