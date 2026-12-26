"""Skill detection and skill-based resume scoring."""
import re

# Display name -> other spellings that count as the same skill.
SKILLS = {
    # Languages
    'Python': (), 'Java': (), 'C++': ('cpp',), 'C#': (), 'C': (), 'JavaScript': (), 'TypeScript': (),
    'Ruby': (), 'PHP': (), 'Swift': ('swiftui',), 'Kotlin': (), 'Go': ('golang',), 'Rust': (),
    # Frameworks and web
    'React': ('reactjs', 'react.js'), 'Angular': ('angularjs',), 'Vue': ('vuejs', 'vue.js'), 'Django': (),
    'Flask': (), 'Spring': ('spring boot', 'springboot'), 'Node.js': ('nodejs', 'node js'),
    'Express': ('express.js', 'expressjs'), 'Laravel': (), 'Ruby on Rails': (), 'FastAPI': (), '.NET': (),
    'HTML': (), 'CSS': (), 'Sass': (), 'Bootstrap': (), 'Tailwind': ('tailwindcss',),
    'REST API': ('rest apis', 'restful'), 'GraphQL': (), 'gRPC': (),
    # Databases
    'SQL': (), 'MySQL': (), 'PostgreSQL': ('postgres',), 'MongoDB': (), 'Cassandra': (), 'Redis': (),
    'Elasticsearch': (), 'Oracle': (), 'NoSQL': (),
    # Cloud and DevOps
    'AWS': ('amazon web services',), 'Azure': (), 'GCP': ('google cloud',), 'Docker': (),
    'Kubernetes': ('k8s',), 'Jenkins': (), 'Git': (), 'GitLab': (), 'GitHub': (), 'CI/CD': (),
    'Terraform': (), 'Ansible': (),
    # AI and data
    'Machine Learning': (), 'Deep Learning': (), 'AI': ('artificial intelligence',),
    'NLP': ('natural language processing',), 'Computer Vision': (), 'TensorFlow': (), 'PyTorch': (),
    'Scikit-learn': ('sklearn', 'scikit learn'), 'Pandas': (), 'NumPy': (), 'Matplotlib': (),
    'Data Analysis': (), 'Data Engineering': (), 'Big Data': (), 'Hadoop': (),
    'Spark': ('apache spark', 'pyspark'), 'Kafka': (), 'Tableau': (), 'Power BI': ('powerbi',),
    # Process, systems, security and design
    'Agile': (), 'Scrum': (), 'Kanban': (), 'Jira': (), 'Confluence': (),
    'Linux': (), 'Unix': (), 'Bash': (), 'Shell Scripting': (), 'PowerShell': (),
    'Cybersecurity': ('cyber security',), 'Penetration Testing': (), 'Encryption': (), 'OAuth': (), 'JWT': (),
    'UI/UX': ('ux/ui',), 'Figma': (), 'Adobe XD': (), 'Sketch': (),
}

# Also ordinary words or letters ("go", "express interest", "AI-powered"), so these
# need matching capitals and must not be part of a hyphenated word.
AMBIGUOUS = {'C', 'Go', 'Rust', 'Swift', 'Spring', 'Express', 'Spark', 'Sketch', 'AI'}


def _pattern(term):
    # PDF text may wrap a multi-word skill onto a new line.
    return r'\s+'.join(re.escape(word) for word in term.split())


def _compile(name, aliases):
    terms = '|'.join(_pattern(term) for term in (name, *aliases))
    # Whole words only, but allow versions such as "Python3" and "HTML5".
    patterns = [re.compile(rf'(?<!\w)(?:{terms})(?![^\W\d_])', re.IGNORECASE)]
    if name in AMBIGUOUS:
        exact = '|'.join({name, name.upper()})
        patterns = [re.compile(rf'(?<![\w-])(?:{exact})(?![\w+#-]|\.\w)')]
        if aliases:
            terms = '|'.join(_pattern(alias) for alias in aliases)
            patterns.append(re.compile(rf'(?<!\w)(?:{terms})(?![^\W\d_])', re.IGNORECASE))
    return patterns


_SKILL_PATTERNS = {name: _compile(name, aliases) for name, aliases in SKILLS.items()}


def extract_skills(text):
    """Return the known skills mentioned in text, in SKILLS order."""
    return [
        name for name, patterns in _SKILL_PATTERNS.items()
        if any(pattern.search(text or '') for pattern in patterns)
    ]


def calculate_resume_match(resume_text, job_description_text):
    """Score a resume by the share of the job's recognised skills it mentions.

    match_percentage is None when the job description names no known skills,
    because there is nothing to score against.
    """
    resume_skills = set(extract_skills(resume_text))
    job_skills = extract_skills(job_description_text)
    matched = [skill for skill in job_skills if skill in resume_skills]
    missing = [skill for skill in job_skills if skill not in resume_skills]
    return {
        'match_percentage': round(100 * len(matched) / len(job_skills)) if job_skills else None,
        'matched_skills': matched,
        'missing_skills': missing,
    }
