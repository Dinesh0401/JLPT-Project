# 🇯🇵 AI Japanese Learning Platform

A full-stack Japanese learning app with AI conversation (Ollama/Llama), JLPT exam practice, vocabulary, grammar, and pronunciation training.

---

## 🚀 QUICK START (Supabase - Recommended)

**Authentication is now set up with Supabase!** Follow these steps:

### 1. Set up Supabase Database

1. Your Supabase project: https://twapojkszkbtsmuznbgo.supabase.co
2. Go to **SQL Editor** → **New Query**
3. Copy all contents from `database/supabase-schema.sql`
4. Paste and click **"Run"**

### 2. Get Your Supabase Anon Key

1. Go to **Settings** → **API** in Supabase
2. Copy the **"anon" "public"** key (long string starting with `eyJ...`)
3. Update `frontend/.env.local`:

```env
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci... (your actual key)
```

### 3. Disable Email Confirmation

1. Go to **Authentication** → **Providers** → **Email**
2. Toggle **OFF** "Confirm email"
3. Click **Save**

### 4. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Visit: http://localhost:3000

### 5. Test Authentication

- Register: http://localhost:3000/register
- Login: http://localhost:3000/login
- Dashboard: http://localhost:3000/dashboard

✅ **That's it!** Authentication is working!

📖 For detailed instructions, see **SUPABASE_SETUP.md** and **SUMMARY.md**

---

## ⚡ Alternative: Local Setup with Docker (For AI Features)

If you want to run the full backend with AI conversation features:

### 1. Prerequisites — install these first

| Tool | Download |
|------|----------|
| Docker Desktop | https://www.docker.com/products/docker-desktop |
| Node.js 20+ | https://nodejs.org |
| Python 3.11+ | https://python.org/downloads |
| Ollama | https://ollama.com/download |

### 2. Pull the Llama model

```bash
ollama pull llama3.2
```

### 3. Set up environment

```bash
cp .env.example .env
# Leave OPENAI_API_KEY and ANTHROPIC_API_KEY blank — Ollama is used by default
```

### 4. Start the database

```bash
docker compose up postgres -d
# Wait 15 seconds for it to be healthy
```

### 5. Start the backend

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

API docs: http://localhost:8000/docs

### 6. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open: http://localhost:3000

### 7. Run everything with Docker (optional)

```bash
docker compose up --build
```

---

## 🗂 Project Structure

```
japanese-learning-platform/
├── backend/                     # FastAPI Python backend
│   ├── app/
│   │   ├── ai/                  # Ollama/OpenAI/Anthropic AI services
│   │   ├── api/                 # REST API route handlers
│   │   ├── models/              # SQLAlchemy ORM models
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   ├── services/            # Auth, JWT, dependencies
│   │   ├── database/            # DB session management
│   │   ├── config.py            # Settings from environment
│   │   └── main.py              # FastAPI app entry point
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/                    # Next.js + TypeScript frontend
│   ├── pages/                   # All app pages
│   ├── components/              # Reusable UI components
│   ├── hooks/                   # Auth store, recorder
│   ├── services/                # Axios API client
│   ├── types/                   # TypeScript interfaces
│   └── styles/                  # Global CSS
├── database/
│   └── migrations/              # SQL schema + seed data
├── docker-compose.yml
└── .env.example
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /auth/register | Register new user |
| POST | /auth/login | Login, get JWT token |
| GET | /vocabulary?level=N5 | List vocabulary by level |
| GET | /grammar?level=N4 | List grammar rules |
| GET | /jlpt/questions?level=N3 | Get exam questions |
| POST | /jlpt/submit | Submit exam answers |
| POST | /conversation/text | Text conversation with AI |
| POST | /conversation/keyword | Keyword dialogue generation |
| POST | /conversation/speech | Speech-to-speech (needs OpenAI key) |
| POST | /pronunciation/check | Score pronunciation |
| GET | /progress/user | Get learning progress |

---

## 🤖 AI Configuration

| Mode | Config needed |
|------|--------------|
| **Ollama (default)** | Install Ollama + `ollama pull llama3.2` |
| **Anthropic Claude** | Set `ANTHROPIC_API_KEY` in `.env` |
| **OpenAI GPT-4** | Set `OPENAI_API_KEY` in `.env` |

The backend auto-detects: if Anthropic key → use Claude, if OpenAI key → use GPT-4, else → use local Ollama.

---

## 🗄 Database Tables

- `users` — accounts with JWT auth
- `vocabulary` — JLPT N5–N2 words with Tanglish explanations
- `grammar_rules` — grammar patterns with examples
- `jlpt_questions` — multiple choice exam questions
- `learning_progress` — per-user progress tracking
- `exam_results` — historical exam scores
- `conversation_sessions` — saved AI chat history
