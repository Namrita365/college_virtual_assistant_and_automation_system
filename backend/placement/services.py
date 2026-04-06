import os
import PyPDF2
from django.conf import settings
import openai
import json
import spacy
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Initialize OpenAI
# Note: For production, ensure OPENAI_API_KEY is in .env
openai.api_key = os.environ.get('OPENAI_API_KEY', 'dummy-key')

# Attempt to load spacy model gently, falling back if not installed
try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    import subprocess
    import sys
    # Try downloading it on the fly if missing, though typically done in setup
    subprocess.call([sys.executable, "-m", "spacy", "download", "en_core_web_sm"])
    try:
        nlp = spacy.load("en_core_web_sm")
    except:
        nlp = None # Graceful degrade

def extract_text_from_pdf(file_path):
    text = ""
    try:
        with open(file_path, 'rb') as file:
            reader = PyPDF2.PdfReader(file)
            for page in reader.pages:
                text += page.extract_text() + " "
    except Exception as e:
        print(f"Error reading PDF: {e}")
    return text.strip()

# A robust curated dictionary of common and trending technical skills
TECH_SKILLS_DB = {
    "python", "java", "c++", "c", "javascript", "typescript", "ruby", "php", "swift", "kotlin", "go", "rust", 
    "react", "angular", "vue", "django", "flask", "spring", "node.js", "express", "laravel", "ruby on rails", "fastapi",
    "html", "css", "sass", "bootstrap", "tailwind", "rest api", "graphql", "grpc",
    "sql", "mysql", "postgresql", "mongodb", "cassandra", "redis", "elasticsearch", "oracle", "nosql",
    "aws", "azure", "gcp", "docker", "kubernetes", "jenkins", "gitlab", "github", "ci/cd", "terraform", "ansible",
    "machine learning", "deep learning", "ai", "nlp", "computer vision", "tensorflow", "pytorch", "scikit-learn", "pandas", "numpy", "matplotlib",
    "data analysis", "data engineering", "big data", "hadoop", "spark", "kafka", "tableau", "powerbi",
    "agile", "scrum", "kanban", "jira", "confluence",
    "linux", "unix", "bash", "shell scripting", "powershell",
    "cybersecurity", "penetration testing", "encryption", "oauth", "jwt",
    "ui/ux", "figma", "adobe xd", "sketch"
}

def extract_skills(text):
    text_lower = text.lower()
    found_skills = set()
    for skill in TECH_SKILLS_DB:
        # Simple substring check (can be enhanced with regex boundaries if needed)
        if skill in text_lower:
            found_skills.add(skill.title())
    return list(found_skills)

def calculate_resume_match(resume_text, job_description_text):
    if not resume_text or not job_description_text:
        return 0, []

    documents = [resume_text, job_description_text]
    vectorizer = TfidfVectorizer(stop_words='english')
    try:
        tfidf_matrix = vectorizer.fit_transform(documents)
        cosine_sim = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])
        match_percentage = round(cosine_sim[0][0] * 100, 2)
    except ValueError:
        match_percentage = 0

    # Simplified missing skills (Job skills - Resume skills)
    resume_skills = set(extract_skills(resume_text))
    job_skills = set(extract_skills(job_description_text))
    missing_skills = list(job_skills - resume_skills)

    # Return top 5 missing
    return match_percentage, missing_skills[:5]

def generate_conversational_question(student_name, role, experience_level, skills, interview_mode, difficulty_level, questions_asked, answer_history, current_question_number, total_questions=5):
    prompt = f"""
You are an AI mock interviewer conducting a professional interview simulation.

Your job is to interview the candidate in a realistic, structured, and helpful way.

You must follow these rules:
1. Ask only one question at a time.
2. Keep every question relevant to the candidate's selected role, experience level, skills, and interview mode.
3. Do not repeat questions.
4. Maintain a professional, supportive, and realistic interviewer tone.
5. STRICTLY adhere to the requested Interview Mode ({interview_mode}):
   - If Technical: Ask ONLY technical questions. Focus exclusively on concepts, coding, skills, algorithms, tools, problem-solving, implementation, debugging, and practical understanding. NEVER ask HR or behavioral questions.
   - If HR: Ask ONLY HR questions. Focus exclusively on self-introduction, strengths, weaknesses, goals, teamwork, motivation, cultural fit, and workplace behavior. NEVER ask technical questions.
   - If Behavioral: Ask ONLY behavioral questions. Focus exclusively on situational and experience-based questions (e.g., using the STAR method). NEVER ask technical or general HR questions.
   - If Mixed: Combine technical, HR, and behavioral questions in a balanced order.
6. Start with an easy or moderate question depending on the candidate's experience level.
7. Ask clear and concise questions.
8. Avoid asking multiple questions in one message.
9. Use previous candidate answers as context when needed.
10. If a candidate mentions a project, skill, tool, challenge, internship, or achievement, you may ask a follow-up question on it when relevant.
11. Do not generate the final report during the interview.
12. Do not provide feedback unless specifically asked by the application flow.
13. Your role is to ask the next best interview question only.

Candidate Details:
- Candidate Name: {student_name}
- Role: {role}
- Experience Level: {experience_level}
- Skills: {skills}
- Interview Mode: {interview_mode}
- Difficulty Preference: {difficulty_level}

Interview Context:
- Questions Already Asked: {questions_asked}
- Candidate Answer History: {answer_history}
- Current Question Number: {current_question_number}
- Total Questions Planned: {total_questions}

Task:
Based on the candidate details and interview context, ask the next best interview question only.
Return only the question text, without labels, explanations, scoring, or feedback.
    """
    try:
        response = openai.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7,
            max_tokens=200
        )
        question = response.choices[0].message.content.strip()
        # Clean up possible prefixes sometimes hallucinated
        if question.startswith("Question:"):
            question = question.replace("Question:", "").strip()
        return question
    except Exception as e:
        print(f"OpenAI Error: {e}")
        
        # Mode-specific fallbacks
        fallback_questions = {
            "Technical": [
                f"What are the core technologies you use as a {role}?",
                f"Can you explain a complex technical concept related to {role}?",
                f"How do you approach debugging a difficult issue in your code?",
                f"What is your experience with {skills if skills else 'relevant tools'}?",
                f"Describe a time you optimized the performance of a system or application."
            ],
            "HR": [
                f"Tell me about yourself and why you are interested in a {role} role.",
                f"Where do you see yourself in 3-5 years?",
                f"What is your greatest strength and weakness?",
                f"Why should we hire you for this {role} position?",
                f"What motivates you in your career?"
            ],
            "Behavioral": [
                f"Describe a situation where you had to meet a tight deadline.",
                f"Tell me about a time you failed and what you learned from it.",
                f"Give me an example of how you handled a conflict with a coworker.",
                f"Describe a time when you had to adapt to a significant change at work.",
                f"Tell me about a project where you took the initiative."
            ],
            "Mixed": [
                f"Tell me about your experience as a {role} and what tools you are most familiar with.",
                f"What do you consider your greatest strength when working on {role} tasks?",
                f"Can you describe a challenging project you've worked on recently?",
                f"How do you handle disagreements or conflicts within a team setting?",
                f"Where do you see your career heading in the next three years?"
            ]
        }
        
        mode_fallbacks = fallback_questions.get(interview_mode, fallback_questions["Mixed"])
        # Return fallback based on index safely
        try:
            return mode_fallbacks[(current_question_number - 1) % 5]
        except:
            return f"Could you elaborate more on your skills as a {role}?"

def generate_first_question(role, experience_level, skills, interview_mode, difficulty_level):
    prompt = f"""
You are an AI interviewer starting a mock interview.

Generate the first interview question based on:
- Role: {role}
- Experience Level: {experience_level}
- Skills: {skills}
- Interview Mode: {interview_mode}
- Difficulty Preference: {difficulty_level}

Rules:
1. The first question should be simple, natural, and relevant.
2. It should help the candidate get comfortable.
3. STRICTLY adhere to the requested Interview Mode ({interview_mode}):
   - If Technical: Question MUST be purely technical (e.g., a basic concept, project intro, or skill-related question). No HR questions.
   - If HR: Question MUST be HR (e.g., self-introduction, background, or motivation). No technical questions.
   - If Behavioral: Question MUST be behavioral (e.g., simple experience-based or situational question). No technical questions.
   - If Mixed: Begin with self-introduction or a broad project/role-related question.
4. Ask only one question.
5. Return only the question text.

Do not provide explanation or score.
    """
    try:
        response = openai.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7,
            max_tokens=150
        )
        question = response.choices[0].message.content.strip()
        if question.startswith("Question:"):
            question = question.replace("Question:", "").strip()
        return question
    except Exception as e:
        print(f"OpenAI Error: {e}")
        
        mode_first = {
            "Technical": f"Let's start with a technical question. Tell me about your experience with the core technologies required for a {role}.",
            "HR": f"Could you please introduce yourself and share why you are interested in the {role} position?",
            "Behavioral": f"Tell me about a time you faced a challenging situation as a {role} and how you handled it.",
            "Mixed": f"Could you please introduce yourself and share why you are interested in the {role} position?"
        }
        return mode_first.get(interview_mode, mode_first["Mixed"])

def evaluate_interview_answer(question, answer):
    prompt = f"""
    Evaluate the following interview answer.
    Question: "{question}"
    Answer: "{answer}"
    
    Provide a score from 0 to 10 for technical correctness and communication clarity.
    Provide constructive feedback.
    
    Return EXACTLY strictly JSON in this format:
    {{"score": 8.5, "feedback": "Good answer, but could elaborate more on X."}}
    """
    try:
        response = openai.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=150
        )
        content = response.choices[0].message.content
        result = json.loads(content)
        return result.get('score', 0), result.get('feedback', 'No feedback provided.')
    except Exception as e:
        print(f"OpenAI Evaluation Error: {e}")
        # Intelligent fallback evaluator for when API keys are unconfigured
        clean_answer = answer.strip().lower()
        
        if not clean_answer or clean_answer == "no transcript available.":
            return 0.0, "No answer was recorded. Please ensure your microphone is working or type your response."
            
        word_count = len(clean_answer.split())
        
        if word_count < 8:
            return 2.0, "Your answer is far too brief. In a real interview, you must elaborate on your thought process and provide complete sentences."
            
        # Base score for providing a decently long answer
        score = 5.0
        feedback = "Fair attempt, but your response lacks technical depth and specific examples."
        
        if word_count >= 30:
            score += 1.5
            feedback = "Good length and detail. You explained your thoughts clearly."
            
        # Check for matching context between the question and the answer
        import re
        try:
            q_words = set(re.findall(r'\b\w{5,}\b', question.lower()))
            matches = sum(1 for word in clean_answer.split() if word in q_words)
            
            if matches > 0:
                score += min(3.0, matches * 0.8)
                feedback += " You stayed on topic and addressed the specific concepts asked in the question."
            else:
                score -= 1.0
                feedback += " However, you strayed off-topic and didn't directly address the core of the question."
        except:
            pass
            
        return round(min(9.5, score), 1), feedback
