# japanses-project — Claude Code Briefing

A Japanese learning platform (Next.js web + FastAPI backend + Supabase) extended
with a **live voice AI sensei** mobile app (Expo) for JLPT preparation.

## The differentiator

A live, video-call-feel spoken Japanese conversation with an **animated sensei**,
focused on JLPT N5–N1 preparation. The user taps a mic button, speaks Japanese,
sensei replies in Japanese with reading + Tanglish explanation, lip-synced to
per-phoneme timing. JLPT mock-test mode reacts with happy/sad/celebrate animations
on right/wrong answers. Three selectable personalities (kawaii / strict / shiba).

## Structure

- `frontend/` — Next.js 14 web app (existing; leave alone unless feature targets web).
- `backend/` — FastAPI + SQLAlchemy + PostgreSQL. AI modules under `backend/app/ai/`.
- `mobile/` — Expo (React Native) JLPT Sensei voice-agent app.
- `database/migrations/` — Raw SQL migrations applied by Postgres container.
- `docs/superpowers/specs/` — Design specs (see `2026-04-22-jlpt-sensei-voice-agent-design.md`).
- `docs/superpowers/plans/` — Implementation plans.

## Free stack (voice agent)

| Layer | Choice | Port / command |
|---|---|---|
| ASR | `faster-whisper` + `kotoba-tech/kotoba-whisper-v2.0-faster` | in-process |
| LLM (sensei) | Ollama `qwen2.5:7b-instruct` (override via `OLLAMA_MODEL_LARGE`) | `localhost:11434` |
| Intent router | Ollama `qwen2.5:3b` (override via `OLLAMA_MODEL_SMALL`) | `localhost:11434` |
| TTS | VOICEVOX engine (native install) — per-mora phoneme timing for lip-sync | `localhost:50021` |
| Auth + DB | Supabase (existing project) — voice-agent uses SQLite locally | — |
| Backend | FastAPI WebSocket at `/ws/voice-agent?token=<JWT>` | `localhost:8000` |
| Mobile | Expo SDK 51 + TypeScript + expo-router | `npx expo start --tunnel` |

## Run (dev — no Docker)

```bash
# 1. Ollama (install from https://ollama.com)
#    `ollama serve` runs automatically on Windows after install.
ollama pull qwen2.5:7b-instruct
ollama pull qwen2.5:3b

# 2. VOICEVOX (optional but needed for lip-sync TTS)
#    Native installer: https://voicevox.hiroshiba.jp/
#    Launch the app — engine listens on http://localhost:50021.
#    If skipped, the mobile app falls back to device-native expo-speech.

# 3. Backend (SQLite by default, no Postgres needed)
cd backend
pip install -r requirements.txt
# First voice-agent run downloads kotoba-whisper-v2.0 (~1.5 GB) via HF cache.
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
# Health check: http://localhost:8000/voice-agent/health
# Returns Ollama reachability + the model tags it sees + VOICEVOX status.

# 4. Mobile
cd mobile
cp .env.local.example .env.local
# Edit .env.local — set EXPO_PUBLIC_BACKEND_*_URL to ws://<your-PC-LAN-IP>:8000
# (find your IP with `ipconfig` on Windows; phone must be on the same Wi-Fi).
npm install
npx expo start --tunnel
# Open Expo Go on your phone, scan the QR.
```

The Postgres docker-compose service still exists for the older Next.js features
that need it; the voice-agent path does NOT require it. SQLite at
`backend/data/japanese_learning.db` is created automatically.

## Conventions

- TypeScript strict everywhere.
- Python: type hints, `async` for I/O. FastAPI routers under `backend/app/api/`.
- Never edit `frontend/` when working on mobile features and vice versa.
- Tests live next to code: `backend/tests/*.py`, `mobile/__tests__/*.test.ts`.
- Supabase auth tokens are the sole auth mechanism.
- WebSocket frames:
  - binary client→server = PCM16 16kHz audio chunks (from on-device VAD) OR raw m4a via `audio_blob` JSON
  - binary server→client = WAV bytes from VOICEVOX
  - JSON = control messages (typed in `mobile/lib/agentSocket.ts::ServerMessage`)

## WebSocket protocol quick reference

Client → server:

| `type` | Payload |
|---|---|
| `config` | `{jlpt_level, character, voice_id}` |
| `audio` (binary) | PCM16 @ 16kHz |
| `audio_blob` | `{b64, mime}` — full-turn m4a/wav, base64 |
| `end_turn` | `{text?}` — optional forced transcript |
| `silence_ping` | `{seconds_idle}` |

Server → client:

| `type` | Payload |
|---|---|
| `asr_partial` | `{text, reading}` |
| `asr_final` | `{text, reading}` |
| `intent` | `{intent, confidence}` |
| `llm_final` | `{jp, reading, tanglish, correction}` |
| `phoneme_frames` | `{frames:[{phoneme,t_start_ms,t_end_ms}]}` |
| `tts_audio` (binary) | WAV bytes |
| `turn_done` | `{latency_ms}` |
| `error` | `{code, message}` |

## Known rough edges

- Whisper first run downloads the model via HuggingFace cache (~1.5GB for kotoba-whisper-v2.0).
- Backend expects `ffmpeg` on PATH to decode m4a uploads from iOS. On Windows: `winget install ffmpeg`.
- Rive upgrade path: swap the emoji-based `mobile/components/Sensei.tsx` for `rive-react-native`. The state-machine contract (state enum + mouth enum + phoneme frames) is already in place.
- VOICEVOX is optional. If not installed, the mobile app falls back to `expo-speech` (no lip-sync, lower quality but works).

### Ollama failing with "llama runner process has terminated"

Two common causes on Windows:

1. **CUDA / GPU error** (e.g. `ptxas fatal: Memory allocation failure` or `cudaMalloc failed`).
   The `_call_ollama` requests already pass `options: {"num_gpu": 0}` to force CPU,
   but the Ollama tray app may still try to load on GPU first. Set
   `CUDA_VISIBLE_DEVICES=` (empty) as a Windows user env var, then restart the
   Ollama tray app.

2. **Out of CPU RAM / pagefile too small** (e.g. `ggml_backend_cpu_buffer_type_alloc_buffer: failed to allocate buffer`).
   Close other apps, or pull a smaller model:
   ```bash
   ollama pull qwen2.5:1.5b
   # then in .env:
   OLLAMA_MODEL_LARGE=qwen2.5:1.5b
   ```
   If you have <8 GB free RAM, prefer the cloud fallback below.

### Cloud-LLM fallback (still free)

If local Ollama can't run on your hardware, switch to Groq's free tier:

1. Get a free key from https://console.groq.com (no credit card required).
2. In `.env`:
   ```
   LLM_PROVIDER=groq
   GROQ_API_KEY=gsk_...
   ```
3. Restart `uvicorn`. The voice agent now uses `llama-3.3-70b-versatile` via Groq —
   far stronger than local 3B/7B and just as free (within rate limits).

The dispatch logic in `conversation.py` honors `LLM_PROVIDER` exactly:
`ollama` (default), `groq`, `anthropic`, `openai`, or `auto` (cascade).

## Auth on /ws/voice-agent

The WebSocket verifies the Supabase JWT passed via `?token=` against `SUPABASE_JWT_SECRET`
(set in `.env`). Algorithm `HS256`, audience `authenticated` (override with
`SUPABASE_JWT_AUDIENCE`). When `SUPABASE_JWT_SECRET` is empty the endpoint enters
**dev mode** — it accepts any non-empty token and tags claims with
`auth_mode: "dev_unverified"`. Always set the secret before exposing the backend
beyond localhost.

## Where to find things

- Spec: `docs/superpowers/specs/2026-04-22-jlpt-sensei-voice-agent-design.md`
- Plan: `docs/superpowers/plans/2026-04-22-jlpt-sensei-voice-agent.md`
- Setup guide: `mobile/SETUP.md`
