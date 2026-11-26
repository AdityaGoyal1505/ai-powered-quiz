# AI-Powered Quiz

A minimal, modern, production-quality AI learning platform built with a **Django** backend and a standalone **React (Vite)** frontend. The application utilizes Google's Gemini AI (`gemini-2.5-flash`) to dynamically synthesize custom quizzes on any topic with variable difficulty, automated scoring, and question-by-question explanations.

---

## Architecture Overview

```text
ai-powered-quiz/
├── backend/                       # Django Backend
│   ├── config/                    # Django project settings & root URLs
│   │   ├── settings.py            # CORS, Session, and CSRF configuration
│   │   └── urls.py                # Main URL router
│   ├── quiz/                      # Core Quiz application
│   │   ├── models.py              # Quiz, Question, QuizAttempt models
│   │   ├── views.py               # Existing server-rendered views
│   │   ├── api_views.py           # REST JSON API endpoints for React
│   │   ├── api_urls.py            # API routing (/api/...)
│   │   └── tests.py               # Unit & integration test suite
│   ├── templates/                 # Server-rendered templates (preserved)
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/                      # Standalone React Frontend
│   ├── public/                    # Static assets & favicon
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/            # Reusable UI (Button, Input, Badge, Modal, etc.)
│   │   │   └── layout/            # Navbar, Sidebar, AppLayout
│   │   ├── context/               # AuthContext & ToastContext
│   │   ├── pages/                 # Landing, Login, Register, Dashboard, Quiz, Results, History
│   │   ├── services/              # Axios instance & API service modules
│   │   ├── styles/                # CSS variables, global styles, utilities
│   │   ├── App.jsx                # Application routes & layout bindings
│   │   └── main.jsx               # React DOM entry point
│   ├── package.json
│   ├── vite.config.js
│   ├── .env
│   └── .env.example
│
└── README.md
```

---

## Design System & Theme

The frontend is styled in plain CSS using CSS variables following a **Premium Dark Theme**:

- **Main Background**: `#101110`
- **Secondary Background**: `#171918`
- **Surface / Card Background**: `#1C1E1D`
- **Elevated Background**: `#222524`
- **Primary Text**: `#F4F3EE`
- **Secondary Text**: `#A1A5A2`
- **Muted Text**: `#747976`
- **Subtle Border**: `rgba(255, 255, 255, 0.08)`
- **Accent Color**: `#D9A45B` (Warm Gold)
- **Accent Hover**: `#E6B86F`
- **Success**: `#4E9F6E`
- **Error**: `#E05252`

---

## Backend Setup (Django)

### 1. Requirements

- Python 3.10+ (Tested on Python 3.12 & 3.14)
- Google Gemini API Key

### 2. Install Dependencies

Navigate to the `backend/` directory:

```bash
cd backend
python -m pip install -r requirements.txt
```

### 3. Environment Variables

Create `backend/.env` based on `backend/.env.example`:

```env
SECRET_KEY=django-insecure-your-secret-key-here
DEBUG=True
GEMINI_API_KEY=your_gemini_api_key_from_google_ai_studio
```

> **Note**: To obtain a Gemini API key, visit [Google AI Studio](https://aistudio.google.com/).

### 4. Database Migrations

Apply migrations to initialize SQLite:

```bash
python manage.py migrate
```

### 5. Run the Backend Test Suite

```bash
python manage.py test quiz
```

### 6. Start Django Server

```bash
python manage.py runserver 127.0.0.1:8000
```

The Django server will run at `http://127.0.0.1:8000`.

---

## Frontend Setup (React + Vite)

### 1. Requirements

- Node.js 18+ (Tested on Node.js v24)
- npm 9+

### 2. Install Dependencies

Navigate to the `frontend/` directory:

```bash
cd frontend
npm install
```

### 3. Environment Variables

Configure `frontend/.env` (matches `frontend/.env.example`):

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

### 4. Development Server

Start the Vite development server:

```bash
npm run dev
```

The frontend will start at `http://localhost:5173`.

### 5. Production Build

Build static distribution files:

```bash
npm run build
```

---

## API Endpoints Reference

All API routes communicate using JSON and enforce Django session-based authentication and CSRF token verification.

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/auth/csrf/` | Retrieve and set CSRF cookie | No |
| `GET` | `/api/auth/me/` | Check authenticated user session | No |
| `POST` | `/api/auth/register/` | Register user (`username`, `password1`, `password2`) | No |
| `POST` | `/api/auth/login/` | Sign in (`username`, `password`) | No |
| `POST` | `/api/auth/logout/` | Sign out and terminate session | No |
| `GET` | `/api/dashboard/` | User recent quizzes, latest attempts, and stats | Yes |
| `POST` | `/api/quizzes/generate/` | Generate quiz with Gemini AI (`topic`, `difficulty`, `count`) | Yes |
| `GET` | `/api/quizzes/<id>/` | Fetch quiz questions (options only; answers hidden) | Yes |
| `POST` | `/api/quizzes/<id>/submit/` | Submit answers, calculate score, return results & explanations | Yes |
| `GET` | `/api/quizzes/<id>/result/` | Retrieve evaluated attempt result with explanations | Yes |
| `GET` | `/api/history/` | List all past quiz attempts for logged-in user | Yes |
| `GET` | `/api/history/<attempt_id>/` | Full breakdown of a specific historical attempt | Yes |
| `GET` | `/api/analytics/weaknesses/` | AI weakness diagnosis, missed sub-concepts, and pending retest tasks | Yes |
| `POST` | `/api/analytics/schedule-test/` | Schedule spaced-repetition test (default 2 days) | Yes |
| `GET` | `/api/analytics/scheduled-tests/` | List pending / active scheduled revision tests | Yes |
| `POST` | `/api/analytics/scheduled-tests/<id>/cancel/` | Cancel a scheduled revision test | Yes |
| `POST` | `/api/analytics/scheduled-tests/<id>/complete/` | Mark scheduled revision test completed | Yes |
| `GET` | `/api/analytics/summary/` | Lifetime topic-agnostic summary & global leaderboard | Yes |

---

## Core Platform Features

1. **AI Weakness Analysis & Targeted Learning Paths (`/weaknesses`)**:
   - Diagnoses topics where accuracy drops below 75%.
   - Extracts specific missed questions and identifies underlying misconceptions.
   - Formulates step-by-step personalized learning strategies.
   - 1-click schedules a 2-day spaced repetition retest visible in the **Pending Tasks & Scheduled Tests** queue.

2. **Overall Summary & Global Scholar Leaderboard (`/summary`)**:
   - Lifetime performance summary across all topics (quizzes, total questions, accuracy, daily streaks, best/weakest domains).
   - Global leaderboard ranking all users with tier badges (Grandmaster, Expert, Scholar) and percentile calculations.
   - Seamless deep link connecting back to Weakness Analysis.

3. **Flexible Question Slider (5 to 25 Questions)**:
   - Dynamic range slider in the quiz creation suite allowing learners to choose anywhere from 5 to 25 questions.
   - Instant duration preview (`~N min`) and quick preset buttons (`5`, `10`, `15`, `20`, `25`).

4. **Dual-Mode Document & PDF Export**:
   - **Student Score Report**: Includes score, percentage, user answers, correct answers, and AI explanations.
   - **Teacher Exam Paper (Worksheet Mode)**: Formats a clean student exam paper with questions and checkbox options only (no answers), plus an optional detached Teacher Answer Key with pedagogical solutions.
   - Exports directly as **Word Document (`.doc`)** (compatible with MS Word, Google Docs, Apple Pages) or **Print / Save as PDF** via optimized print CSS.

---

## Security & Session Architecture

- **Django Session Authentication**: Authentication uses secure HTTP-only cookies (`sessionid`) with `SameSite=Lax`.
- **CSRF Protection**: All mutating requests (`POST`, `PUT`, `DELETE`) require the `X-CSRFToken` header. Axios extracts the `csrftoken` cookie or fetches it on boot via `/api/auth/csrf/`.
- **Hidden Answers**: The quiz endpoint `/api/quizzes/<id>/` strictly omits `correct_answer` and `explanation`. Evaluation happens server-side only upon quiz submission.
- **Resource Ownership**: Users can only view, submit, or review quizzes and attempts that belong to their own account.
