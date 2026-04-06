# College Virtual Assistant & Automation System

A production-ready, highly decoupled full-stack web application designed to streamline and automate day-to-day college operations. Built for modularity, scalability, and an excellent user aesthetic.

## 🚀 Key Features

*   **Role-Based Security & Auth**: Full JWT implementation with access control tailored for `Student` and `Staff` roles.
*   **Certificate Generation**: Automated, dynamic PDF certificate generation (`Bonafide`, `Study`, etc.) powered by **ReportLab**.
*   **Complaints Dashboard**: Centralized hub to register issues, track real-time resolution status across campus departments.
*   **Event Management**: Staff can curate and publish campus-wide events. Students can seamlessly explore and register for them.
*   **AI Placement Assistant**: 
    *   **Resume Parsing & Matching**: Leverages `spaCy` and TF-IDF similarity to score Student Resumes against Placement Drive requirements.
    *   **AI Mock Interviews**: Uses OpenAI's language models to conduct dynamic, targeted technical interviews based on selected job roles.

## 💻 Tech Stack

**Backend System (`/backend`)**
- Python 3.12+ 
- Django & Django REST Framework (DRF)
- SQLite Database (easily hot-swappable to PostgreSQL)
- JWT Authentication (`djangorestframework-simplejwt`)
- Automated NLP & Vectorization (`pdfplumber`, `scikit-learn`, `spaCy`)
- Swagger API Docs (`drf-yasg`)

**Frontend Application (`/frontend`)**
- React 18 & Vite Server
- Modern Routing UI (`react-router-dom`)
- Global State via React `Context API`
- Tailwind CSS (Fluid & dynamic layouts with Glassmorphism)
- Axios & Lucide React Iconography

---

## 🛠️ Installation & Setup (Local Development)

### 1. Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies (All packages have been pre-installed in the environment)
pip install django djangorestframework djangorestframework-simplejwt drf-yasg django-cors-headers reportlab openai spacy scikit-learn pdfplumber

# Download English NLP model
python -m spacy download en_core_web_sm

# Add your OpenAI Key inside the backend folder
# create a .env file with OPENAI_API_KEY=sk-....

# Apply migrations
python manage.py makemigrations accounts certificates complaints events placement
python manage.py migrate

# Run the Django server
python manage.py runserver
```

### 2. Frontend Setup

```bash
cd frontend

# Install Node modules
npm install

# Run the Vite Dev Server
npm run dev
```

Navigate to [http://localhost:5173](http://localhost:5173/) to access the system.

*(Swagger Backend API documentation is always available at `http://localhost:8000/swagger/`)*

## 🛡️ Architecture & Structure

This application successfully adheres to a decoupled Clean Architecture pattern.

*   `college_va/`: Core Django configurations
*   `accounts/`: Custom `User` Model, authentication API Views and JWT Serializers.
*   `certificates/`: ReportLab logic and PDF persistence.
*   `complaints/`: Staff operational views and ticketing APIs.
*   `events/`: General Campus news and event participation tracks.
*   `placement/`: Contains isolated ML utilities (Resume Spacy parsing, TF-IDF Vectorization logic, and OpenAI prompt structures).
