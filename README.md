# 💪 FitGPT – AI Fitness Coach

A production-ready, full-stack GPT fitness app: a real-time streaming AI coach, personalised workout plans, weight-progress tracking and live calorie/protein targets, with user accounts and a database.

**Stack:** React 18 + Vite · FastAPI + Pydantic · SQLAlchemy 2 + PostgreSQL (SQLite for local dev) · JWT auth · OpenAI GPT API (streaming + JSON mode) · Docker · GitHub Actions CI

## Features
- **Real-time AI coach** – GPT replies stream token by token with a Stop button; the user's profile is injected into the prompt for personalised advice. Chat history is saved per user.
- **Workout plan generator** – GPT returns a structured JSON plan (validated with Pydantic) based on days/week, session length, equipment and experience. Plans are saved to "My Plans".
- **Progress tracker** – log weight daily (one entry per day, editable), see a trend chart and total change; the latest weight updates the profile.
- **Fitness calculator** – BMI, BMR (Mifflin-St Jeor), TDEE, goal calories with safe minimums, protein and water targets; updates live.
- **Accounts & privacy** – sign up / log in with JWT; salted PBKDF2-SHA256 password hashing; every query is scoped to the signed-in user.
- **Production hardening** – rate limiting on login and AI endpoints, security headers, required secrets in production, Postgres URL handling for cloud hosts, structured logging, health check.
- **Demo mode** – runs fully without an OpenAI key using a built-in mock coach, so anyone can try it free.
- **One-service deploy** – FastAPI serves the built React app, so the whole product is one Docker container.

## Project structure
```
fitgpt/
├── backend/
│   ├── app/
│   │   ├── main.py        # API routes + serves the React build
│   │   ├── auth.py        # JWT tokens + current-user dependency
│   │   ├── passwords.py   # PBKDF2 password hashing
│   │   ├── ratelimit.py   # sliding-window rate limiter
│   │   ├── database.py    # SQLAlchemy engine/session
│   │   ├── models.py      # User, Message, Plan, WeightEntry tables
│   │   ├── llm.py         # OpenAI streaming + JSON plans + demo mode
│   │   ├── fitness.py     # BMI/BMR/TDEE calculations
│   │   └── schemas.py     # Pydantic request/response models
│   ├── tests/             # unit + API tests (auth, privacy, history, progress, rate limits)
│   └── requirements.txt
├── frontend/src/
│   ├── App.jsx, api.js, styles.css
│   └── components/        # AuthPage, Chat, PlanGenerator, MyPlans, PlanView, Progress, Calculator, ProfileForm
├── Dockerfile             # builds frontend + backend into one image
├── docker-compose.yml     # app + PostgreSQL
├── render.yaml            # one-click Render deploy
└── .github/workflows/ci.yml
```

## Quick start with Docker (easiest)
```bash
docker compose up --build
```
Open **http://localhost:8000**, sign up, and start chatting. Add your key for real GPT answers:
```bash
OPENAI_API_KEY=sk-... JWT_SECRET=some-long-random-string docker compose up --build
```

## Local development (hot reload)
**Backend**
```bash
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                              # set JWT_SECRET; OPENAI_API_KEY optional
uvicorn app.main:app --reload --port 8000         # API docs: http://localhost:8000/docs
```
**Frontend** (new terminal)
```bash
cd frontend
npm install
npm run dev                                       # http://localhost:5173
```
**Tests**
```bash
cd backend && python -m pytest
```

## Deploy free on Render
1. Push this folder to a GitHub repo.
2. On render.com: **New → Blueprint** → pick the repo. `render.yaml` creates the web service and a PostgreSQL database, and generates `JWT_SECRET`.
3. Paste your `OPENAI_API_KEY` in the service's Environment tab (or leave it empty for demo mode).
4. Open your `https://<name>.onrender.com` link.

Notes: free web services sleep after inactivity (first load takes ~1 minute), and Render's free Postgres expires after 30 days. Upgrade it or point `DATABASE_URL` to a free Neon/Supabase database for a long-lived demo.

## Environment variables
| Variable | Purpose | Default |
|---|---|---|
| `OPENAI_API_KEY` | Live GPT; empty = demo mode | – |
| `OPENAI_MODEL` | Chat model | `gpt-4o-mini` |
| `JWT_SECRET` | Token signing key (**required when `ENV=production`**) | dev secret |
| `DATABASE_URL` | SQLAlchemy URL; `postgres://` URLs are converted automatically | `sqlite:///./fitgpt.db` |
| `ACCESS_TOKEN_MINUTES` | Login session length | `1440` |
| `AUTH_RATE_PER_MIN` / `AI_RATE_PER_MIN` | Rate limits | `10` / `20` |
| `FRONTEND_ORIGIN` | CORS origins (dev server) | `http://localhost:5173` |

## API
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Status and mode (openai/demo) |
| POST | `/api/metrics` | BMI, BMR, TDEE, targets from profile |
| POST | `/api/auth/register` · `/api/auth/login` | Create account / log in → JWT |
| GET | `/api/auth/me` | Current user + saved profile 🔒 |
| PUT | `/api/profile` | Save profile 🔒 |
| POST | `/api/chat` | Streaming coach reply, saved to history 🔒 |
| GET / DELETE | `/api/history` | Read / clear chat history 🔒 |
| POST · GET | `/api/plan` · `/api/plans` | Generate & save plan / list plans 🔒 |
| DELETE | `/api/plans/{id}` | Delete own plan 🔒 |
| GET · POST | `/api/progress` | List / log weight (upsert per day) 🔒 |
| DELETE | `/api/progress/{id}` | Delete own entry 🔒 |

🔒 = needs `Authorization: Bearer <token>`

## Ideas to extend
Alembic migrations · refresh tokens · Redis-backed rate limits · food-photo calorie estimation with GPT vision · push reminders.

> FitGPT provides general fitness guidance, not medical advice.
