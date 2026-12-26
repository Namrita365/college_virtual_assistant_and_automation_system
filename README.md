# College Virtual Assistant & Automation System

A full-stack web app that brings everyday college tasks into one place: certificate requests, complaints, event registration and placement preparation. It has separate access for students, staff and admins.

**Live demo:** https://college-virtual-assistant-and-autom.vercel.app

Choose **Student Login** and use roll number `DEMO001`. The password is available on request.

> The demo runs on free hosting, so the first load can take about a minute. Data added to the demo is temporary.

## Features

- **Accounts and roles:** JWT login for students, staff and admins. Students can sign up themselves; only an admin can create staff accounts.
- **Certificates:** students request Bonafide or Study certificates, an admin approves or rejects them, and approved ones download as PDFs. Requests left pending for 7 days are rejected automatically.
- **Complaints:** students raise complaints and follow their status. Admins and grievance officers update and resolve them.
- **Events:** students register for campus events. Registration closes at the deadline, or when the event starts if no deadline is set.
- **Placement drives:** students browse drives and apply until the deadline.
- **Resume matching:** compares the skills in a resume with those in a job description, then shows a score with the matched and missing skills.
- **Mock interviews:** five questions based on role, skills, mode and difficulty, with a score and feedback for each answer.

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, Vite 6, Tailwind CSS 4, React Router, Axios |
| Backend | Python 3.12, Django 6, Django REST Framework, Simple JWT |
| Database | SQLite by default, PostgreSQL through `DATABASE_URL` |
| Documents | ReportLab (creating PDFs), PyPDF2 (reading resumes) |
| Hosting | Vercel (frontend), Render (backend) |

## How it works

The React app calls a REST API and sends a JWT with each request. The backend checks the user's role and enforces rules such as registration deadlines, so they can't be bypassed from the browser.

- **Match score:** the percentage of recognised skills in the job description that also appear in the resume. Skills and their aliases are listed in `backend/placement/skills.py`.
- **Mock interviews:** use the OpenAI API when `OPENAI_API_KEY` is set. Without a key, as in the live demo, they use preset questions and basic scoring.

```text
backend/
  accounts/       users, roles, login, admin tools, demo data
  certificates/   requests, approval and PDF generation
  complaints/     complaint tracking
  events/         events and registration
  placement/      drives, resume matching, mock interviews
  college_va/     Django settings and URLs
frontend/
  src/pages/      one file per screen
  src/services/   API client
```

## Run it locally

You need Python 3.12+ and Node.js 20+.

### Backend

```bash
cd backend
python -m venv venv

# Windows
.\venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

To add demo accounts and sample data, set `DEMO_PASSWORD` (at least 10 characters) in `backend/.env`, then run:

```bash
python manage.py seed_demo
```

This creates the student `DEMO001`, plus `demo.staff@example.com` and `demo.admin@example.com`.

### Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. API documentation is at http://localhost:8000/swagger/.

### Environment variables

All are optional for local use. Backend variables can go in `backend/.env`.

| Variable | Used by | Purpose |
|---|---|---|
| `SECRET_KEY` | Backend | Required when `DEBUG` is off |
| `DEBUG` | Backend | On locally, off on Render |
| `ALLOWED_HOSTS` | Backend | Comma-separated host names |
| `CORS_ALLOW_ALL_ORIGINS` | Backend | Set to `False` to restrict which sites can call the API |
| `CORS_ALLOWED_ORIGINS` | Backend | Comma-separated list of allowed sites |
| `DATABASE_URL` | Backend | Use PostgreSQL instead of SQLite |
| `DEMO_PASSWORD` | Backend | Password for the demo accounts |
| `OPENAI_API_KEY` | Backend | AI-generated interview questions and feedback |
| `VITE_API_URL` | Frontend | Backend address |

## Tests

```bash
cd backend
python manage.py test accounts certificates complaints events placement
```

The tests cover role permissions, password handling, registration deadlines, certificate access and resume matching.
