# AI Japanese JLPT Sensei — Real-Time Voice Companion (Mobile)

Sub-project 1 of 3. Mobile-first. Completely free to build. Self-hosted backend.

---

## Context

The existing `japanses-project` repo is a Next.js + FastAPI + Supabase Japanese learning platform with vocabulary, grammar, JLPT practice, and a non-streaming chat/pronunciation feature. It works, but it looks like every other Japanese learning app. Users are telling the owner "this already exists."

This sub-project adds the single feature that differentiates it from Duolingo, Bunpo, and Renshuu:

> **A live, video-call-feel conversation with an animated anime sensei, focused on JLPT preparation.**

Duolingo has animated characters but you cannot *talk* to them. Other apps have voice input but it's scripted prompts, not conversation. No one has combined live duplex Japanese voice conversation + a reactive animated tutor + JLPT-specific adaptive tutoring.

**Goals**
- Ship a mobile app where a user taps one button and has a lively spoken Japanese conversation with an animated sensei.
- Sensei feels alive: lip-syncs to speech, blinks, breathes, reacts to right/wrong answers, prompts when the user goes silent.
- Content is JLPT-adaptive: vocabulary, grammar, and mock-test questions scale to the user's target level (N5–N1).
- Zero cost to build and run locally. No paid APIs. Runs on the user's own PC + phone.
- Reuse the existing FastAPI backend and Supabase auth — do not fork them.

**Non-goals (explicitly deferred)**
- Web version of the voice agent — separate sub-project later.
- Cloud deployment for external users — local-only for now; Cloudflare Tunnel is the sharing mechanism.
- App Store / Play Store submission.
- Translation feature, pronunciation-scoring as a separate page (pronunciation feedback now lives inside live conversation).
- Dashboard / sessions-history animations — plain UI elsewhere.
- Payments, subscriptions, multi-tenant.

---

## High-level Architecture

```
┌────────────────────────────────────┐                          ┌─────────────────────────────────────────────────────┐
│  Expo Mobile App                   │                          │  FastAPI Backend (existing, extended)               │
│                                    │                          │                                                     │
│  • expo-av mic capture             │   WebSocket              │  /ws/voice-agent  (new endpoint)                    │
│  • Silero VAD (onnx, on-device)    │   audio chunks ─────────►│   │                                                 │
│  • Rive animated sensei            │                          │   ├─► faster-whisper + kotoba-whisper-v2.0          │
│      - state machine driven        │  ◄──── asr_partial ──────│   │     → partial + final Japanese transcripts      │
│      - lip-sync to VOICEVOX        │  ◄──── asr_final ────────│   │                                                 │
│      - reactive expressions        │                          │   ├─► Intent router (small Ollama call)             │
│  • Supabase auth (reuse web)       │  ◄──── llm_delta ────────│   │     → { conversation | grammar_q | jlpt_quiz   │
│  • Session transcripts             │                          │   │       | pronunciation_correct | silence_prompt }│
│                                    │  ◄──── phoneme_frames ───│   ├─► Ollama qwen2.5:14b-instruct                   │
│                                    │                          │   │     → streamed Japanese + reading + Tanglish    │
│                                    │  ◄──── tts_audio (mp3) ──│   └─► VOICEVOX engine (Docker, local)               │
│                                    │                          │         → Japanese audio + per-mora phoneme timing  │
└────────────────────────────────────┘                          │                                                     │
                                                                │  Supabase: user_profiles, conversation_sessions,    │
                                                                │            conversation_turns (NEW)                 │
                                                                └─────────────────────────────────────────────────────┘
```

One WebSocket per active session. Every message (ASR deltas, LLM deltas, phoneme frames, TTS audio) drives the Rive sensei's state machine in real time.

---

## Stack (all free)

| Layer | Choice | Why |
|---|---|---|
| Mobile | Expo SDK (latest) + TypeScript + Expo Router | One codebase, iOS + Android, free SDK, Expo Go for testing on your phone |
| Animation | Rive + `rive-react-native` | Free runtime, state machines, can react to live events (lip-sync, expressions). Lottie can't. |
| ASR | `kotoba-tech/kotoba-whisper-v2.0-faster` via `faster-whisper` | Best free Japanese ASR. CTranslate2 backend = 4× faster than vanilla Whisper. |
| LLM | Ollama + `qwen2.5:14b-instruct` (fallback `qwen2.5:7b-instruct` for ≤8GB RAM) | Strongest free open model for Japanese + reasoning at this size. |
| TTS | VOICEVOX engine (Docker container) | Free, offline, high-quality Japanese TTS. Exposes phoneme timing needed for lip-sync. |
| VAD | `silero-vad` ONNX via `onnxruntime-react-native` | Runs on device. Only sends speech chunks to server → saves bandwidth, cuts latency. |
| Readings / romaji | `pykakasi` | Converts kanji → hiragana → romaji for the transcript UI. |
| Auth + DB | Supabase free tier (existing project) | Already in place. 50k MAU free. |
| Backend | Existing FastAPI + PostgreSQL + Docker Compose | Reused, extended with one new WebSocket endpoint. |

Total cost: **$0** for development and personal use on your own hardware.

---

## Critical files

### New files

| Path | Purpose |
|---|---|
| `mobile/` | Expo app root (new directory at repo top level) |
| `mobile/app/(auth)/login.tsx` | Login screen (reuses Supabase) |
| `mobile/app/(auth)/register.tsx` | Register + JLPT level selection |
| `mobile/app/(onboarding)/choose-sensei.tsx` | Character picker (kawaii / strict / shiba mascot) |
| `mobile/app/(tabs)/agent.tsx` | **Main screen**: animated sensei + voice conversation |
| `mobile/app/(tabs)/jlpt.tsx` | JLPT mock test mode (sensei narrates questions) |
| `mobile/app/(tabs)/sessions.tsx` | Past conversation transcripts |
| `mobile/app/(tabs)/settings.tsx` | Backend URL, voice, character, level |
| `mobile/components/Sensei.tsx` | Rive component, state machine wrapper |
| `mobile/components/MicButton.tsx` | Tap-to-talk + waveform indicator |
| `mobile/components/LiveTranscript.tsx` | Streamed ASR text with reading + Tanglish |
| `mobile/hooks/useVoiceSession.ts` | Owns mic + VAD + WebSocket + playback + sensei state |
| `mobile/hooks/useAuthStore.ts` | Mirrors `frontend/hooks/useAuthStore.ts` |
| `mobile/lib/supabase.ts` | Mirrors `frontend/lib/supabase.ts` |
| `mobile/lib/vad.ts` | Silero VAD wrapper |
| `mobile/lib/agentSocket.ts` | WebSocket client with reconnect + message dispatch |
| `mobile/assets/sensei/kawaii.riv` | Rive character (MVP = simple blob, upgrade later) |
| `mobile/assets/sensei/strict.riv` | Strict sensei character |
| `mobile/assets/sensei/shiba.riv` | Shiba mascot |
| `backend/app/api/voice_agent.py` | New FastAPI WebSocket endpoint |
| `backend/app/ai/voicevox_client.py` | VOICEVOX HTTP client, exposes phoneme timing |
| `backend/app/ai/intent_router.py` | Tiny LLM-based intent classifier |
| `backend/app/ai/prompts/sensei_system_prompt.md` | Versioned in-app Sensei persona prompt |
| `backend/app/ai/prompts/intent_router_prompt.md` | Intent classifier prompt |
| `database/migrations/002_conversation_turns.sql` | New `conversation_turns` table |
| `CLAUDE.md` | Project-level Claude Code briefing (conventions, run commands, architecture summary) |

### Files to extend (not rewrite)

| Path | Change |
|---|---|
| `backend/app/main.py` | Register `voice_agent.router`. Startup hook loads Whisper model once. |
| `backend/app/ai/speech_recognition.py` | Add `transcribe_stream()` that buffers + emits partials via `faster-whisper`. |
| `backend/requirements.txt` | Add `faster-whisper`, `pykakasi`, `websockets`, `silero-vad-fork` (server-side backup VAD). |
| `docker-compose.yml` | Add `voicevox` service (`voicevox/voicevox_engine:cpu-latest`). |
| `database/supabase-schema.sql` | Append `conversation_turns` table + RLS policies. |

### Files NOT to touch

Everything under `frontend/` (the Next.js web app). It stays working as-is. The mobile app is separate and uses the same backend.

---

## Component design

### 1. Mobile app entry points

**Onboarding flow (first launch only):**
1. Login / Register (Supabase).
2. Pick JLPT level: N5 / N4 / N3 / N2 / N1.
3. Pick sensei character (3 options, preview animation plays on tap).
4. Set backend URL (default `http://<LAN-IP>:8000`; also works with Cloudflare Tunnel URL).

**Main tab bar (after onboarding):**
- 先生 (Sensei) — main voice agent
- JLPT — mock test mode
- 履歴 (History) — past sessions
- 設定 (Settings)

### 2. Voice Agent screen (`agent.tsx`)

**Layout:**
```
┌─────────────────────────────┐
│                             │
│      [ Rive Sensei ]        │  ← top 55% of screen
│                             │
├─────────────────────────────┤
│ Live transcript (you):      │
│   今日は天気がいいですね     │
│   [reading] [tanglish]      │
├─────────────────────────────┤
│ Sensei:                     │
│   そうですね！散歩しましょうか │
│   [reading] [tanglish]      │
├─────────────────────────────┤
│      [ 🎤 Mic Button ]      │
└─────────────────────────────┘
```

**Interaction:**
- Tap mic → enter "call" mode. Mic stays open; on-device VAD gates what gets sent.
- Tap again → end call. Session saved to Supabase.
- Sensei proactively speaks first (「こんにちは！今日はどんな話をしましょうか？」).
- No "wait for my turn" UI — it's continuous.

### 3. `useVoiceSession` hook

Central orchestrator. Owns:
- Mic permission + `expo-av` recorder in streaming mode.
- Silero VAD (ONNX) — decides when to forward audio frames.
- WebSocket to `/ws/voice-agent` (auto-reconnect with exponential backoff).
- TTS audio playback queue (`expo-av` `Audio.Sound`).
- Sensei state — emits state machine inputs to the Rive component.

Event flow:
```
mic frame → VAD → (if speech) send audio → server
server → asr_partial → update transcript + set sensei=listening
server → asr_final → set sensei=thinking
server → llm_delta → update reply bubble
server → phoneme_frames → set sensei mouth shape per phoneme
server → tts_audio → enqueue, play, set sensei=speaking
user silent >5s while idle → send silence_ping → server may emit proactive prompt
```

### 4. Sensei component (Rive)

One Rive artboard per character, each exposing the same state machine contract:

**State machine inputs (from app):**
| Input | Type | Values |
|---|---|---|
| `state` | enum | idle / listening / thinking / speaking / happy / sad / celebrating |
| `mouth` | enum | closed / a / i / u / e / o / n |
| `eye_target_x` | number | -1.0 … 1.0 (for eye tracking) |
| `eye_target_y` | number | -1.0 … 1.0 |
| `blink` | trigger | fires randomly every 3–5s |

**State machine outputs: none** (Rive drives visuals only; app owns logic).

MVP character = simple vector shapes (circle head, two eyes, eyebrows, mouth, mouth phonemes as 6 keyframes). Upgrade to detailed anime art later without changing the contract.

### 5. Backend WebSocket endpoint (`/ws/voice-agent`)

**Auth:** accepts Supabase JWT via `?token=` query param. Verified against `supabase.auth.getUser()` equivalent.

**Message types:**

Client → server:
| Type | Payload | Notes |
|---|---|---|
| `config` (json) | `{ jlpt_level, character, voice_id }` | Sent first, once |
| `audio` (binary) | 20 ms PCM16 @ 16 kHz | Only when VAD says "speech" |
| `end_turn` (json) | `{}` | Client signals user finished speaking |
| `silence_ping` (json) | `{ seconds_idle }` | Triggers proactive prompt if long |

Server → client:
| Type | Payload |
|---|---|
| `asr_partial` (json) | `{ text, reading }` |
| `asr_final` (json) | `{ text, reading, tanglish }` |
| `intent` (json) | `{ intent, confidence }` |
| `llm_delta` (json) | `{ text_delta }` |
| `llm_final` (json) | `{ text, reading, tanglish, correction? }` |
| `phoneme_frames` (json) | `[{ phoneme, t_start_ms, t_end_ms }]` for lip-sync |
| `tts_audio` (binary) | mp3 chunks, aligned to phoneme timing |
| `error` (json) | `{ code, message }` |

**Turn pipeline:**
```
audio ──► whisper chunked transcribe ──► emit asr_partial every ~500ms
end_turn ──► finalize asr ──► asr_final + intent classification
                                 │
                                 ├─ conversation / grammar_q / jlpt_quiz → build prompt → Ollama stream → llm_delta
                                 └─ pronunciation_correct → short correction reply

silence_ping (client) ──► bypass intent router ──► canned encouragement prompt ──► Ollama → llm_delta
Ollama final ──► VOICEVOX /audio_query (gets phonemes+timing) → emit phoneme_frames
                 VOICEVOX /synthesis (mp3) → stream tts_audio chunks
```

### 6. ASR — `faster-whisper` + `kotoba-whisper-v2.0`

- Model loaded once at FastAPI startup. Held as a module-level singleton in `speech_recognition.py`.
- Streaming method buffers audio frames; every ~1s of audio it runs `transcribe()` on the buffer with `beam_size=1` and emits the latest text as `asr_partial`.
- `asr_final` runs one more pass with `beam_size=5` on the full turn for higher accuracy.
- First run downloads ~1.5 GB model to HuggingFace cache. One-time.
- CPU: ~1–2 s partial latency. GPU (if available): real-time.

### 7. LLM — Ollama + qwen2.5:14b-instruct

- Setup: `ollama pull qwen2.5:14b-instruct`.
- Reuse existing `backend/app/ai/conversation.py` Ollama client. Extend it with a `stream_chat()` method that yields deltas.
- System prompt (full text in `backend/app/ai/prompts/sensei_system_prompt.md`):

```
あなたは「先生」— a patient JLPT preparation tutor and conversation companion.

## Core rules
- The student's target JLPT level is {level}. Adjust vocabulary, grammar, and sentence length strictly to this level. Never use grammar above their level without a brief explanation.
- Respond in Japanese FIRST. Then, on separate lines, provide:
  - READING: hiragana/katakana reading of every kanji in your reply
  - TANGLISH: a short Tanglish (Tamil + English) explanation for learners whose L1 is Tamil
- When the student makes a grammar mistake or mispronunciation (visible from the transcript), gently correct it in ONE sentence BEFORE continuing the conversation. Do not lecture.
- If the student has been silent for >5s and you receive a silence_prompt, ask an encouraging open question at their level. Never scold.
- Keep replies short — 1–3 sentences max. This is a spoken conversation, not an essay.
- Occasionally (every ~5 turns) slip in a JLPT-style mini-quiz relevant to the current topic. Example: "ところで — quick question: どれが正しい？ a) 行く b) 行きる c) 行きます"
- Persona: {character_persona}

## Character personas
- kawaii: warm, cheerful, uses ね and よ often, encouraging
- strict: composed, formal, uses です/ます, higher expectations
- shiba: playful mascot, short sentences, lots of わん, keeps it simple

## Output format (always)
JP: <Japanese reply>
READING: <reading>
TANGLISH: <tanglish>
CORRECTION: <one sentence or empty>
```

### 8. Intent router

Tiny zero-shot classifier. Reuse the Ollama 7B or use keyword heuristics first, LLM fallback.

Categories: `conversation | grammar_question | jlpt_quiz_request | pronunciation_correct | out_of_scope`. (Translation and silence-prompt handling live outside this classifier — translation is deferred, silence is triggered by the `silence_ping` client message.)

Prompt in `backend/app/ai/prompts/intent_router_prompt.md`. Single-shot call, max 10 tokens output.

### 9. TTS — VOICEVOX

- Docker service: `voicevox/voicevox_engine:cpu-latest` on port 50021.
- Flow: `/audio_query` returns a JSON spec with per-mora timing (this is gold for lip-sync). Then `/synthesis` returns the WAV.
- Backend converts WAV → mp3 chunks as it streams.
- `voicevox_client.py` exposes `synthesize_with_phonemes(text, speaker_id)` → `(AsyncIterator[bytes], List[PhonemeFrame])`.
- Character → voice mapping (defaults):
  - kawaii → Zundamon (speaker_id 3)
  - strict → Shikoku Metan (speaker_id 2)
  - shiba → Kasukabe Tsumugi (speaker_id 8), pitch +10%
- Fallback: if VOICEVOX isn't running, mobile uses `expo-speech` native Japanese voice (lower quality, no lip-sync).

### 10. Lip-sync math

VOICEVOX `/audio_query` returns `accent_phrases[].moras[]`, each with `{ text, consonant?, vowel, vowel_length, consonant_length? }`. We concat moras into `PhonemeFrame[]`:

```python
frames = []
t = 0
for phrase in query.accent_phrases:
    for mora in phrase.moras:
        if mora.consonant_length:
            frames.append({"phoneme": mora.consonant, "t_start_ms": t, "t_end_ms": t + mora.consonant_length * 1000})
            t += mora.consonant_length * 1000
        frames.append({"phoneme": mora.vowel, "t_start_ms": t, "t_end_ms": t + mora.vowel_length * 1000})
        t += mora.vowel_length * 1000
```

Mobile maps each phoneme to one of 7 mouth shapes (`a/i/u/e/o/n/closed` — matching the Rive contract in Section 4), updates the Rive `mouth` input using the audio's `currentTime`. Consonants inherit the shape of the following vowel. Simple, runs at 60 fps, no ML needed.

### 11. JLPT Mock Test screen (`jlpt.tsx`)

- Uses existing `ExamPaper` table + backend `/jlpt/questions` endpoint.
- Each question: sensei reads aloud via TTS (listening comprehension style). Four tappable options.
- On answer: sensei reacts (happy / sad state trigger), then reads the explanation.
- Score summary at the end with celebration animation.
- Not streaming — this is turn-based, simpler.

### 12. Data model (extend existing Supabase schema)

Existing table reused: `conversation_sessions (id, user_id, started_at, ended_at, topic?)`.

New child table:

```sql
create table public.conversation_turns (
  id                       uuid primary key default gen_random_uuid(),
  session_id               uuid not null references public.conversation_sessions(id) on delete cascade,
  turn_index               int  not null,
  user_transcript_jp       text,
  user_transcript_reading  text,
  agent_reply_jp           text,
  agent_reply_reading      text,
  agent_reply_tanglish     text,
  correction               text,
  intent                   text,
  latency_ms               int,
  created_at               timestamptz not null default now(),
  unique (session_id, turn_index)
);

alter table public.conversation_turns enable row level security;

create policy "turns are visible to session owner"
  on public.conversation_turns for select
  using (
    exists (
      select 1 from public.conversation_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );

create policy "turns writable by session owner"
  on public.conversation_turns for insert
  with check (
    exists (
      select 1 from public.conversation_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );
```

### 13. CLAUDE.md (project brief)

Short markdown file at repo root documenting:
- What the project is and the differentiator.
- Stack summary (frontend web = Next.js, mobile = Expo, backend = FastAPI, DB = Supabase).
- How to run each piece (`npm run dev`, `uvicorn`, `docker compose up voicevox`, `ollama pull`).
- Conventions (auth via Supabase, voice agent protocol, Rive state contract).
- Where prompts live (`backend/app/ai/prompts/`).
- How to add a new sensei character (drop `.riv` file, register in `mobile/lib/characters.ts`).

Written so a fresh Claude Code session can pick up work without re-deriving everything.

---

## Verification / how we'll know it works

1. **Backend boots clean** — `docker compose up voicevox postgres`, `ollama pull qwen2.5:14b-instruct`, `uvicorn app.main:app --reload`. Check `GET /health` and `GET /voice-agent/health` both 200.
2. **ASR unit test** — feed a 5-second Japanese WAV fixture into `transcribe_stream()`, assert at least one `asr_partial` arrives within 2 s and `asr_final` text is non-empty.
3. **VOICEVOX unit test** — call `synthesize_with_phonemes("こんにちは")`, assert mp3 stream yields ≥1 chunk and phoneme frames cover the entire duration.
4. **Intent router unit test** — 10 fixture utterances (5 conversation, 2 grammar, 2 jlpt, 1 out-of-scope), assert ≥8/10 correct.
5. **Supabase migration applies** — run `002_conversation_turns.sql` in Supabase SQL editor, insert + select a test turn as an authed user, verify RLS blocks other users.
6. **Mobile end-to-end (manual)** — `cd mobile && npx expo start --tunnel`, open Expo Go on a real phone:
   - Login succeeds.
   - Sensei picker shows 3 characters with idle animations.
   - Tap mic, say 「今日は何をしましょうか？」.
   - Within 2 s: partial transcript appears. Within 3 s: sensei enters `thinking`, then `speaking` with mouth moving. TTS plays.
   - Interrupt sensei by speaking again — mic takes over, sensei returns to `listening`.
   - Stay silent for 6 s — sensei emits an encouraging prompt.
7. **JLPT mode** — open 3 N5 questions, answer 2 correctly and 1 wrong, verify sensei's reaction animations fire and a score summary appears.
8. **Regression** — open the existing web app (`cd frontend && npm run dev`), log in, verify all existing pages still render. No backend routes should have changed.

---

## Build order (6 visible milestones)

1. **Backbone** — Expo scaffold, Supabase login reused, tab bar, empty sensei screen with static image. Pushable to Expo Go.
2. **Backend streaming** — `/ws/voice-agent` endpoint, Whisper streaming, hard-coded TTS of "こんにちは" on any input. Verify round trip.
3. **LLM + prompt** — Ollama streaming wired in, sensei replies in Japanese, transcripts stored to Supabase.
4. **Rive sensei (MVP blob)** — one state-machine character with mouth shapes + idle blink. Lip-sync to VOICEVOX timing. Character state driven from hook.
5. **Onboarding + three characters** — sensei picker, three Rive files (simple variants), JLPT level picker.
6. **JLPT mock test + polish** — test screen, reactive expressions on right/wrong, session history screen, CLAUDE.md written.

Each milestone is demo-able on its own.

---

## Known risks / open questions

- **RAM on your PC.** Qwen 14B needs ~16 GB. If your laptop is 8 GB, the plan falls back to `qwen2.5:7b-instruct`. Confirm your RAM before starting Milestone 3.
- **iOS mic permission + background audio** on Expo Go can be flaky. If blocked, fall back to short turn-based capture instead of continuous.
- **Rive + Expo Go compatibility.** `rive-react-native` requires a dev client on some Expo SDK versions. If Expo Go doesn't run Rive, Milestone 4 switches to `npx expo run:ios` / `npx expo run:android` with a custom dev client (still free).
- **Character assets.** Designing polished anime sensei art takes artistic skill. MVP ships with simple vector blobs drawn in Rive's free editor; replacing them later is asset-only, no code change.

These are all recoverable; none block the spec.

---

## Plan-file note

This file sits in `C:\Users\sjdin\.claude\plans\encapsulated-popping-lark.md` because plan mode only allows editing this one file. Once the user approves and we exit plan mode, this content should be committed into the repo at `docs/superpowers/specs/2026-04-22-jlpt-sensei-voice-agent-design.md` for durable reference.
