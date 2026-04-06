import sqlite3
import urllib.request
import json
import ssl
import urllib.error

ssl._create_default_https_context = ssl._create_unverified_context

conn = sqlite3.connect('backend/db.sqlite3')
c = conn.cursor()
c.execute("SELECT email, roll_number FROM accounts_user WHERE role='Student' AND roll_number IS NOT NULL LIMIT 1")
student = c.fetchone()
print("Student:", student)
email, roll = student

# Login
req = urllib.request.Request(
    'http://localhost:8000/api/auth/login/', 
    data=json.dumps({'email': roll, 'password': 'password123'}).encode('utf-8'), 
    headers={'Content-Type': 'application/json'}
)
try:
    res = urllib.request.urlopen(req)
    data = json.loads(res.read().decode('utf-8'))
    token = data['access']
    print("Logged in, token:", token[:10])
    
    # Change pass
    req2 = urllib.request.Request(
        'http://localhost:8000/api/auth/change-password/', 
        data=json.dumps({'old_password': 'password123', 'new_password': 'newpassword123'}).encode('utf-8'), 
        headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {token}'},
        method='PUT'
    )
    res2 = urllib.request.urlopen(req2)
    print("Change Pass Result:", res2.read().decode('utf-8'))
except urllib.error.HTTPError as e:
    print("HTTP Error:", e.code, e.read().decode('utf-8'))
