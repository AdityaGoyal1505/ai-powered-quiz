# AI-Powered Quiz - Backend (Django REST API Engine)

A production-grade, secure Django backend powering the **AI-Powered Quiz** platform. The backend provides dynamic AI quiz synthesis using Google Gemini AI (`google-genai` SDK), server-side scoring, hidden answer security, spaced repetition tracking, performance weakness diagnosis, and global scholar leaderboards.

---

## 1. Architecture & Design Principles

```text
backend/
├── manage.py                     # Django administrative controller
├── requirements.txt              # Production and development dependencies
├── .env.example                  # Environment configuration template
├── .gitignore                    # Git exclusions
├── config/                       # Project configuration package
│   ├── settings.py               # Security, CORS, CSRF, and session settings
│   ├── urls.py                   # Root URL router
│   ├── wsgi.py                   # WSGI entry point for production servers
│   └── asgi.py                   # ASGI entry point for asynchronous servers
└── quiz/                         # Core quiz domain application
    ├── models.py                 # Quiz, Question, QuizAttempt, ScheduledTest models
    ├── serializers.py            # DRF serializers (includes hidden answer security)
    ├── permissions.py            # Object ownership permissions
    ├── utils.py                  # Topic sanitization and streak algorithms
    ├── admin.py                  # Django administrative dashboards
    ├── views.py                  # Health check & template views
    ├── api_views.py              # REST API controllers
    ├── api_urls.py               # API route definitions (/api/...)
    ├── tests.py                  # Comprehensive unit & integration tests
    ├── services/
    │   ├── gemini_service.py     # Gemini AI client, generation & fallback heuristics
    │   ├── quiz_service.py       # Atomic quiz creation & scoring engine
    │   └── analytics_service.py  # Weakness diagnosis & leaderboard aggregation
    └── migrations/               # Database schema migrations
```

### Core Architecture Highlights
- **Strict Answer Concealment**: Active test sessions only deliver questions and options. Correct answers and pedagogical explanations are concealed on the server until submission is completed.
- **Session-Based Authentication**: Maintains secure HTTP-only cookies compatible with Django's native session store and CSRF protection.
- **AI Reliability & Graceful Degradation**: Gemini calls are validated, sanitized, and supported by rule-based heuristic fallbacks if rate limits or network failures occur.
- **Atomic Transactions**: Quiz generation and attempts are committed within database transactions to ensure data consistency.

---

## 2. Prerequisites

- **Python 3.10+** (Tested on Python 3.12 & 3.14)
- **pip** (Python package installer)
- **Google Gemini API Key** (obtain free from [Google AI Studio](https://aistudio.google.com/))
- **SQLite** (built-in default) or **PostgreSQL** (for production)

---

## 3. Installation & Virtual Environment Setup

### Windows (PowerShell)
```powershell
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv .venv

# Activate virtual environment
.\.venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt
```

### Linux & macOS (Bash / Zsh)
```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python3 -m venv .venv

# Activate virtual environment
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

---

## 4. Environment Variables Configuration

Copy the `.env.example` file to create `.env`:

### Windows (PowerShell)
```powershell
Copy-Item .env.example .env
```

### Linux & macOS (Bash)
```bash
cp .env.example .env
```

### Configuration Options (`.env`)

| Variable | Description | Default in Development |
|---|---|---|
| `SECRET_KEY` | Django cryptographic signing key | Dev fallback key |
| `DEBUG` | Enable debug mode (`True`/`False`) | `True` |
| `GEMINI_API_KEY` | Google Gemini API key from AI Studio | Required for AI generation |
| `ALLOWED_HOSTS` | Comma-separated hostnames | `localhost,127.0.0.1` |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origins | `http://localhost:5173,http://127.0.0.1:5173` |
| `CSRF_TRUSTED_ORIGINS` | Trusted origins for CSRF | `http://localhost:5173,http://127.0.0.1:5173` |
| `DATABASE_URL` | Optional PostgreSQL / MySQL database URL | SQLite (`db.sqlite3`) |

---

## 5. Database Initialization & Migrations

Apply database migrations to set up user accounts, quizzes, questions, attempts, and spaced repetition tables:

```bash
python manage.py makemigrations
python manage.py migrate
```

To create an administrator account for accessing the Django Admin (`http://127.0.0.1:8000/admin/`):

```bash
python manage.py createsuperuser
```

---

## 6. Running the Development Server

Start the Django development server:

```bash
python manage.py runserver 127.0.0.1:8000
```

The API will now be listening at `http://127.0.0.1:8000`.

---

## 7. Running the Automated Test Suite

The test suite validates authentication, CSRF, security constraints, answer concealment, AI response parsing, and leaderboard calculations with mocked AI calls:

```bash
python manage.py test quiz
```

---

## 8. Complete API Endpoints Reference

All endpoints are prefixed with `/api/`.

### Authentication

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/auth/csrf/` | Retrieve and set CSRF cookie | No |
| `GET` | `/api/auth/me/` | Verify current session and fetch user object | No |
| `POST` | `/api/auth/register/` | Register new user (`username`, `password1`, `password2`) | No |
| `POST` | `/api/auth/login/` | Authenticate user credentials and create session | No |
| `POST` | `/api/auth/logout/` | Sign out and terminate session | No |

### Dashboard

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/dashboard/` | Retrieve user stats, recent quizzes, and recent attempts | Yes |

### Quiz Lifecycle

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/quizzes/generate/` | Synthesize quiz questions via Gemini AI (`topic`, `difficulty`, `count`) | Yes |
| `GET` | `/api/quizzes/<id>/` | Fetch quiz for test taker (Answers & explanations concealed) | Yes |
| `POST` | `/api/quizzes/<id>/submit/` | Submit answers, calculate score, return result & explanations | Yes |
| `GET` | `/api/quizzes/<id>/result/` | Retrieve evaluated attempt result (supports `?attempt_id=`) | Yes |

### History

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/history/` | List all past quiz attempts for logged-in user | Yes |
| `GET` | `/api/history/<attempt_id>/` | Retrieve full question breakdown for a specific past attempt | Yes |

### Analytics, Weakness & Spaced Repetition

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/analytics/weaknesses/` | AI weakness diagnosis, weak sub-concepts, and pending retest tasks | Yes |
| `POST` | `/api/analytics/schedule-test/` | Schedule spaced-repetition test (default 2 days) | Yes |
| `GET` | `/api/analytics/scheduled-tests/` | List pending / active scheduled revision tests | Yes |
| `POST` | `/api/analytics/scheduled-tests/<id>/cancel/` | Cancel a scheduled revision test | Yes |
| `POST` | `/api/analytics/scheduled-tests/<id>/complete/` | Mark scheduled revision test as completed | Yes |
| `GET` | `/api/analytics/summary/` | Lifetime topic-agnostic summary & global leaderboard | Yes |

---

## 9. Production Deployment Considerations

1. **Security Settings**:
   - Set `DEBUG=False` in production `.env`.
   - Set a strong, randomly generated `SECRET_KEY`.
   - Enforce HTTPS and configure `CSRF_COOKIE_SECURE=True` and `SESSION_COOKIE_SECURE=True`.
2. **Database**:
   - Provide a managed PostgreSQL connection URL in `DATABASE_URL` (e.g., `postgres://user:pass@host:5432/dbname`).
3. **WSGI / ASGI Server**:
   - Run with Gunicorn or Uvicorn behind a reverse proxy (e.g., Nginx, Caddy, or Cloudflare):
     ```bash
     gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 4
     ```
4. **Static Files**:
   - Collect static assets using `python manage.py collectstatic --noinput`.
