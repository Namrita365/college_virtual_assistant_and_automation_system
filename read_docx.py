import sys
try:
    import docx
except ImportError:
    print("python-docx not installed")
    sys.exit(1)

doc = docx.Document(r'C:\Users\HP\Downloads\PSCMR 3.4 (1).docx')
print('\n'.join([p.text for p in doc.paragraphs]))

