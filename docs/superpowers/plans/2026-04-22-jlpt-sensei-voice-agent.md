# JLPT Sensei Voice Agent — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a live, video-call-feel Japanese voice conversation with an animated Rive sensei to the existing `japanses-project` repo, mobile-first (Expo). Completely free stack: kotoba-whisper (ASR) + Ollama qwen2.5 (LLM) + VOICEVOX (TTS). Reuses existing FastAPI backend and Supabase auth.

**Architecture:** One new WebSocket endpoint (`/ws/voice-agent`) on the existing FastAPI backend streams audio up from an Expo mobile app and streams back ASR partials, LLM text deltas, phoneme timing (for lip-sync), and TTS audio. A Rive state machine in the mobile app drives the animated sensei based on those events.

**Tech Stack:** FastAPI (existing), `faster-whisper` + kotoba-whisper-v2.0, Ollama + qwen2.5:14b-instruct (fallback 7b), VOICEVOX Docker, pykakasi, Expo SDK + TypeScript, `rive-react-native`, `expo-av`, `onnxruntime-react-native` (Silero VAD), Supabase.

**Source spec:** `docs/superpowers/specs/2026-04-22-jlpt-sensei-voice-agent-design.md`

---

## File Structure

### New backend files
- `backend/app/api/voice_agent.py` — WebSocket endpoint
- `backend/app/ai/voicevox_client.py` — VOICEVOX HTTP client with phoneme timing
- `backend/app/ai/intent_router.py` — Lightweight LLM intent classifier
- `backend/app/ai/streaming_asr.py` — faster-whisper streaming wrapper
- `backend/app/ai/prompts/sensei_system_prompt.md` — Versioned persona prompt
- `backend/app/ai/prompts/intent_router_prompt.md` — Intent classifier prompt
- `backend/tests/test_intent_router.py`
- `backend/tests/test_streaming_asr.py`
- `backend/tests/test_voicevox_client.py`
- `backend/tests/test_voice_agent_ws.py`
- `database/migrations/002_conversation_turns.sql`

### Modified backend files
- `backend/requirements.txt` — add faster-whisper, pykakasi, websockets, pytest, pytest-asyncio
- `backend/app/main.py` — register voice_agent router, load Whisper on startup
- `backend/app/ai/conversation.py` — add `stream_chat_sensei()` for streaming Japanese replies
- `docker-compose.yml` — add `voicevox` service

### New mobile app (new top-level directory `mobile/`)
- `mobile/package.json`, `mobile/app.json`, `mobile/tsconfig.json`
- `mobile/app/_layout.tsx` — Root layout with auth gate
- `mobile/app/(auth)/login.tsx`, `mobile/app/(auth)/register.tsx`
- `mobile/app/(onboarding)/choose-level.tsx`, `mobile/app/(onboarding)/choose-sensei.tsx`
- `mobile/app/(tabs)/_layout.tsx`
- `mobile/app/(tabs)/agent.tsx` — Main voice agent screen
- `mobile/app/(tabs)/jlpt.tsx` — Mock test mode
- `mobile/app/(tabs)/sessions.tsx` — History
- `mobile/app/(tabs)/settings.tsx`
- `mobile/components/Sensei.tsx` — Rive state-machine wrapper
- `mobile/components/MicButton.tsx`
- `mobile/components/LiveTranscript.tsx`
- `mobile/components/AgentReply.tsx`
- `mobile/hooks/useAuth.ts`
- `mobile/hooks/useVoiceSession.ts` — Owns mic/VAD/WS/playback/state
- `mobile/hooks/useSettings.ts`
- `mobile/lib/supabase.ts`
- `mobile/lib/agentSocket.ts` — WebSocket client with reconnect
- `mobile/lib/vad.ts` — Silero VAD wrapper
- `mobile/lib/audio.ts` — Recording + playback queue
- `mobile/lib/senseiState.ts` — Maps events → Rive state machine inputs
- `mobile/lib/phonemeMap.ts` — Japanese phoneme → mouth-shape mapping
- `mobile/assets/sensei/kawaii.riv`, `strict.riv`, `shiba.riv` (placeholder .riv files)
- `mobile/__tests__/phonemeMap.test.ts`
- `mobile/__tests__/senseiState.test.ts`

### Project-level
- `CLAUDE.md` — Project briefing for Claude Code sessions

### Files NOT touched
- Everything under `frontend/` (web app stays as-is)

---

## Phase 1 — Backend foundation

### Task 1.1: Add Python dependencies

**Files:**
- Modify: `backend/requirements.txt`

- [ ] **Step 1: Append new deps**

Add these lines to `backend/requirements.txt`:

```
faster-whisper>=1.0.3
pykakasi>=2.2.1
websockets>=12.0
pytest>=8.0.0
pytest-asyncio>=0.23.0
numpy>=1.26.0
```

- [ ] **Step 2: Install**

Run: `cd backend && pip install -r requirements.txt`
Expected: all packages install; faster-whisper pulls CTranslate2.

- [ ] **Step 3: Commit**

```bash
git add backend/requirements.txt
git commit -m "feat(backend): add faster-whisper, pykakasi, websockets, pytest deps for voice agent"
```

---

### Task 1.2: Add VOICEVOX to docker-compose

**Files:**
- Modify: `docker-compose.yml`

- [ ] **Step 1: Add voicevox service**

Insert this service block between `backend` and `frontend` in `docker-compose.yml`:

```yaml
  voicevox:
    image: voicevox/voicevox_engine:cpu-latest
    container_name: jp_voicevox
    restart: unless-stopped
    ports:
      - "50021:50021"
    tty: true
```

- [ ] **Step 2: Pull and start**

Run: `docker compose pull voicevox && docker compose up -d voicevox`
Expected: Pulls ~2GB image. Container `jp_voicevox` becomes healthy.

- [ ] **Step 3: Smoke-test**

Run: `curl -s http://localhost:50021/speakers | head -c 200`
Expected: JSON array of speakers starting with `[{"name":"四国めたん"...`

- [ ] **Step 4: Commit**

```bash
git add docker-compose.yml
git commit -m "feat(infra): add VOICEVOX engine container for Japanese TTS"
```

---

### Task 1.3: Database migration — conversation_turns

**Files:**
- Create: `database/migrations/002_conversation_turns.sql`

- [ ] **Step 1: Write migration**

```sql
-- 002_conversation_turns.sql
-- Stores each user turn + agent reply inside a voice session.

create table if not exists conversation_turns (
    id uuid primary key default gen_random_uuid(),
    session_id uuid not null references conversation_sessions(id) on delete cascade,
    turn_index int not null,
    user_transcript_jp text,
    user_transcript_reading text,
    agent_reply_jp text,
    agent_reply_reading text,
    agent_reply_tanglish text,
    agent_correction text,
    intent text,
    latency_ms int,
    created_at timestamptz not null default now()
);

create index if not exists idx_conversation_turns_session
    on conversation_turns(session_id, turn_index);

-- RLS
alter table conversation_turns enable row level security;

drop policy if exists "Users can read own turns" on conversation_turns;
create policy "Users can read own turns" on conversation_turns
    for select using (
        exists (
            select 1 from conversation_sessions s
            where s.id = conversation_turns.session_id
              and s.user_id = auth.uid()
        )
    );

drop policy if exists "Users can insert own turns" on conversation_turns;
create policy "Users can insert own turns" on conversation_turns
    for insert with check (
        exists (
            select 1 from conversation_sessions s
            where s.id = conversation_turns.session_id
              and s.user_id = auth.uid()
        )
    );
```

- [ ] **Step 2: Apply to Supabase**

Run via Supabase SQL editor, or locally:
`docker compose exec postgres psql -U jpuser -d japanese_learning -f /docker-entrypoint-initdb.d/002_conversation_turns.sql`

Expected: `CREATE TABLE`, `CREATE INDEX`, `ALTER TABLE`, two `CREATE POLICY` lines.

- [ ] **Step 3: Commit**

```bash
git add database/migrations/002_conversation_turns.sql
git commit -m "feat(db): add conversation_turns table with RLS for voice sessions"
```

---

## Phase 2 — Backend voice agent

### Task 2.1: Streaming ASR wrapper (TDD)

**Files:**
- Create: `backend/app/ai/streaming_asr.py`
- Create: `backend/tests/__init__.py` (empty)
- Create: `backend/tests/test_streaming_asr.py`

- [ ] **Step 1: Write the failing test**

```python
# backend/tests/test_streaming_asr.py
import numpy as np
import pytest
from app.ai.streaming_asr import StreamingASR


@pytest.mark.asyncio
async def test_streaming_asr_emits_final_on_flush():
    asr = StreamingASR(model_name="tiny", language="ja")  # tiny for test speed
    await asr.start()
    silence = np.zeros(16000, dtype=np.int16).tobytes()
    asr.push_pcm16(silence)
    result = await asr.finalize()
    assert "text" in result
    assert "reading" in result
    assert isinstance(result["text"], str)


@pytest.mark.asyncio
async def test_streaming_asr_reset_clears_buffer():
    asr = StreamingASR(model_name="tiny", language="ja")
    await asr.start()
    asr.push_pcm16(np.zeros(8000, dtype=np.int16).tobytes())
    asr.reset()
    result = await asr.finalize()
    assert result["text"] == ""
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && pytest tests/test_streaming_asr.py -v`
Expected: ImportError/ModuleNotFoundError for `app.ai.streaming_asr`.

- [ ] **Step 3: Implement StreamingASR**

```python
# backend/app/ai/streaming_asr.py
"""
Streaming ASR wrapper around faster-whisper.
Emits partials from a rolling buffer; emits finals on flush.
Uses kotoba-whisper-v2.0 for Japanese in production; 'tiny' in tests.
"""
from __future__ import annotations

import asyncio
import io
import threading
from typing import AsyncIterator, Optional

import numpy as np

_SAMPLE_RATE = 16000
_PARTIAL_WINDOW_SEC = 1.0  # emit a partial every ~1s of buffered audio


class StreamingASR:
    _shared_model = None
    _shared_model_name: Optional[str] = None
    _shared_lock = threading.Lock()

    def __init__(self, model_name: str = "kotoba-tech/kotoba-whisper-v2.0-faster",
                 language: str = "ja", compute_type: str = "int8"):
        self.model_name = model_name
        self.language = language
        self.compute_type = compute_type
        self._buffer = bytearray()
        self._last_partial_len = 0

    @classmethod
    def _load_model(cls, name: str, compute_type: str):
        with cls._shared_lock:
            if cls._shared_model is None or cls._shared_model_name != name:
                from faster_whisper import WhisperModel
                cls._shared_model = WhisperModel(name, device="cpu", compute_type=compute_type)
                cls._shared_model_name = name
        return cls._shared_model

    async def start(self) -> None:
        await asyncio.to_thread(self._load_model, self.model_name, self.compute_type)
        self._buffer = bytearray()
        self._last_partial_len = 0

    def push_pcm16(self, data: bytes) -> None:
        self._buffer.extend(data)

    def reset(self) -> None:
        self._buffer = bytearray()
        self._last_partial_len = 0

    def _buffer_to_float32(self) -> np.ndarray:
        if not self._buffer:
            return np.zeros(0, dtype=np.float32)
        pcm = np.frombuffer(bytes(self._buffer), dtype=np.int16)
        return pcm.astype(np.float32) / 32768.0

    async def maybe_partial(self) -> Optional[dict]:
        # Emit a partial if buffer grew past the last partial by >= _PARTIAL_WINDOW_SEC
        samples = len(self._buffer) // 2
        if samples - self._last_partial_len < int(_SAMPLE_RATE * _PARTIAL_WINDOW_SEC):
            return None
        self._last_partial_len = samples
        return await self._transcribe(beam_size=1)

    async def finalize(self) -> dict:
        return await self._transcribe(beam_size=5)

    async def _transcribe(self, beam_size: int) -> dict:
        audio = self._buffer_to_float32()
        if audio.size == 0:
            return {"text": "", "reading": ""}
        model = self._load_model(self.model_name, self.compute_type)

        def _run():
            segments, _ = model.transcribe(
                audio,
                language=self.language,
                beam_size=beam_size,
                vad_filter=False,
            )
            return "".join(seg.text for seg in segments).strip()

        text = await asyncio.to_thread(_run)
        reading = _to_reading(text) if text else ""
        return {"text": text, "reading": reading}


def _to_reading(text: str) -> str:
    try:
        import pykakasi
        kks = pykakasi.kakasi()
        tokens = kks.convert(text)
        return "".join(t["hira"] for t in tokens)
    except Exception:
        return ""
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend && pytest tests/test_streaming_asr.py -v`
Expected: both tests pass. First run downloads tiny whisper model (~40MB).

- [ ] **Step 5: Commit**

```bash
git add backend/app/ai/streaming_asr.py backend/tests/__init__.py backend/tests/test_streaming_asr.py
git commit -m "feat(ai): streaming ASR wrapper around faster-whisper with pykakasi readings"
```

---

### Task 2.2: VOICEVOX client (TDD with network)

**Files:**
- Create: `backend/app/ai/voicevox_client.py`
- Create: `backend/tests/test_voicevox_client.py`

- [ ] **Step 1: Write the failing test**

```python
# backend/tests/test_voicevox_client.py
import pytest
from app.ai.voicevox_client import VoicevoxClient, VoicevoxUnavailable


@pytest.mark.asyncio
async def test_voicevox_synthesize_returns_audio_and_phonemes():
    client = VoicevoxClient(base_url="http://localhost:50021")
    if not await client.is_available():
        pytest.skip("VOICEVOX not running on localhost:50021")
    result = await client.synthesize("こんにちは", speaker_id=2)
    assert isinstance(result["audio"], (bytes, bytearray))
    assert len(result["audio"]) > 1000
    assert isinstance(result["phonemes"], list)
    assert all("phoneme" in p and "t_start_ms" in p and "t_end_ms" in p for p in result["phonemes"])


@pytest.mark.asyncio
async def test_voicevox_unavailable_raises():
    client = VoicevoxClient(base_url="http://localhost:59999")
    with pytest.raises(VoicevoxUnavailable):
        await client.synthesize("テスト", speaker_id=2)
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && pytest tests/test_voicevox_client.py -v`
Expected: ImportError.

- [ ] **Step 3: Implement VoicevoxClient**

```python
# backend/app/ai/voicevox_client.py
"""
VOICEVOX Engine HTTP client.
Two-step synthesis:
  POST /audio_query?text=...&speaker=... → accent_phrases + timing
  POST /synthesis?speaker=... (body: audio_query) → WAV bytes

We extract per-mora phoneme timing from accent_phrases.mora_list so the
mobile app can lip-sync the Rive sensei.
"""
from __future__ import annotations

import httpx
from typing import List, Dict, Any

_TIMEOUT = 30.0


class VoicevoxUnavailable(RuntimeError):
    pass


class VoicevoxClient:
    def __init__(self, base_url: str = "http://localhost:50021"):
        self.base_url = base_url.rstrip("/")

    async def is_available(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=2.0) as client:
                r = await client.get(f"{self.base_url}/version")
                return r.status_code == 200
        except Exception:
            return False

    async def synthesize(self, text: str, speaker_id: int = 2) -> Dict[str, Any]:
        try:
            async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
                q = await client.post(
                    f"{self.base_url}/audio_query",
                    params={"text": text, "speaker": speaker_id},
                )
                q.raise_for_status()
                audio_query = q.json()

                s = await client.post(
                    f"{self.base_url}/synthesis",
                    params={"speaker": speaker_id},
                    json=audio_query,
                    headers={"Content-Type": "application/json"},
                )
                s.raise_for_status()
                audio_bytes = s.content
        except (httpx.ConnectError, httpx.ReadError, httpx.TimeoutException) as e:
            raise VoicevoxUnavailable(f"VOICEVOX unreachable at {self.base_url}: {e}")

        phonemes = _extract_phonemes(audio_query)
        return {"audio": audio_bytes, "phonemes": phonemes, "mime": "audio/wav"}


def _extract_phonemes(audio_query: dict) -> List[Dict[str, Any]]:
    """Walk accent_phrases → moras, accumulate start/end in ms."""
    out: List[Dict[str, Any]] = []
    t_ms = 0.0
    pre_silence_ms = float(audio_query.get("prePhonemeLength", 0.0)) * 1000.0
    t_ms += pre_silence_ms

    for phrase in audio_query.get("accent_phrases", []):
        for mora in phrase.get("moras", []):
            consonant = mora.get("consonant")
            consonant_length = float(mora.get("consonant_length") or 0.0) * 1000.0
            vowel = mora.get("vowel") or ""
            vowel_length = float(mora.get("vowel_length") or 0.0) * 1000.0
            if consonant and consonant_length > 0:
                out.append({
                    "phoneme": consonant,
                    "t_start_ms": round(t_ms, 2),
                    "t_end_ms": round(t_ms + consonant_length, 2),
                })
                t_ms += consonant_length
            if vowel:
                out.append({
                    "phoneme": vowel.lower(),
                    "t_start_ms": round(t_ms, 2),
                    "t_end_ms": round(t_ms + vowel_length, 2),
                })
                t_ms += vowel_length
        pause = phrase.get("pause_mora")
        if pause:
            pause_len = float(pause.get("vowel_length") or 0.0) * 1000.0
            t_ms += pause_len
    return out
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend && pytest tests/test_voicevox_client.py -v`
Expected: both pass if VOICEVOX is up; otherwise first test skips cleanly.

- [ ] **Step 5: Commit**

```bash
git add backend/app/ai/voicevox_client.py backend/tests/test_voicevox_client.py
git commit -m "feat(ai): VOICEVOX HTTP client with per-mora phoneme timing extraction"
```

---

### Task 2.3: Intent router (TDD, mocked LLM)

**Files:**
- Create: `backend/app/ai/prompts/intent_router_prompt.md`
- Create: `backend/app/ai/intent_router.py`
- Create: `backend/tests/test_intent_router.py`

- [ ] **Step 1: Write the prompt**

Create `backend/app/ai/prompts/intent_router_prompt.md`:

```markdown
You are a classifier. Given a student's Japanese utterance, pick ONE intent from:

- conversation — normal chat, greetings, small talk
- grammar_question — asking about grammar rules or meaning
- jlpt_quiz — asking to be quizzed on JLPT vocab/grammar
- pronunciation_help — asking help to pronounce something
- out_of_scope — anything unrelated to Japanese learning

Respond ONLY with JSON: {"intent": "<name>", "confidence": 0.0-1.0}
```

- [ ] **Step 2: Write the failing test**

```python
# backend/tests/test_intent_router.py
import pytest
from unittest.mock import AsyncMock, patch
from app.ai.intent_router import classify_intent, ALLOWED_INTENTS


@pytest.mark.asyncio
async def test_classify_intent_returns_valid_intent():
    with patch("app.ai.intent_router._llm_classify",
               new=AsyncMock(return_value={"intent": "conversation", "confidence": 0.9})):
        result = await classify_intent("こんにちは")
        assert result["intent"] == "conversation"
        assert 0.0 <= result["confidence"] <= 1.0


@pytest.mark.asyncio
async def test_classify_intent_falls_back_on_invalid():
    with patch("app.ai.intent_router._llm_classify",
               new=AsyncMock(return_value={"intent": "foo", "confidence": 0.4})):
        result = await classify_intent("???")
        assert result["intent"] == "conversation"  # safe default


@pytest.mark.asyncio
async def test_classify_intent_handles_llm_failure():
    with patch("app.ai.intent_router._llm_classify",
               new=AsyncMock(side_effect=RuntimeError("boom"))):
        result = await classify_intent("test")
        assert result["intent"] == "conversation"
        assert result["confidence"] == 0.0


def test_allowed_intents_list():
    assert "conversation" in ALLOWED_INTENTS
    assert "grammar_question" in ALLOWED_INTENTS
    assert "jlpt_quiz" in ALLOWED_INTENTS
    assert "pronunciation_help" in ALLOWED_INTENTS
    assert "out_of_scope" in ALLOWED_INTENTS
```

- [ ] **Step 3: Run test to verify it fails**

Run: `cd backend && pytest tests/test_intent_router.py -v`
Expected: ImportError.

- [ ] **Step 4: Implement intent_router**

```python
# backend/app/ai/intent_router.py
"""
Lightweight intent classifier. Uses Ollama by default; any configured cloud
provider works via the existing conversation._call_* helpers.
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Dict

import httpx

from app.config import get_settings

settings = get_settings()

ALLOWED_INTENTS = {
    "conversation",
    "grammar_question",
    "jlpt_quiz",
    "pronunciation_help",
    "out_of_scope",
}

_PROMPT_PATH = Path(__file__).parent / "prompts" / "intent_router_prompt.md"
_SYSTEM_PROMPT: str = _PROMPT_PATH.read_text(encoding="utf-8")

_OLLAMA_URL = "http://localhost:11434/api/generate"
_OLLAMA_MODEL_SMALL = "qwen2.5:3b"  # fast classifier model


async def classify_intent(user_text: str) -> Dict[str, float | str]:
    try:
        raw = await _llm_classify(user_text)
        intent = raw.get("intent")
        conf = float(raw.get("confidence", 0.0))
        if intent not in ALLOWED_INTENTS:
            return {"intent": "conversation", "confidence": max(conf, 0.3)}
        return {"intent": intent, "confidence": conf}
    except Exception as e:
        print(f"[intent_router] fallback due to: {e}")
        return {"intent": "conversation", "confidence": 0.0}


async def _llm_classify(user_text: str) -> Dict:
    prompt = f"{_SYSTEM_PROMPT}\n\nUtterance: {user_text}\nJSON:"
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(_OLLAMA_URL, json={
            "model": _OLLAMA_MODEL_SMALL,
            "prompt": prompt,
            "stream": False,
            "format": "json",
        })
        r.raise_for_status()
        raw = r.json().get("response", "")
        match = re.search(r"\{.*\}", raw, re.DOTALL)
        if not match:
            raise ValueError("no JSON in LLM response")
        return json.loads(match.group())
```

- [ ] **Step 5: Run test to verify it passes**

Run: `cd backend && pytest tests/test_intent_router.py -v`
Expected: 4 passing.

- [ ] **Step 6: Commit**

```bash
git add backend/app/ai/intent_router.py backend/app/ai/prompts/intent_router_prompt.md backend/tests/test_intent_router.py
git commit -m "feat(ai): intent router classifier with Ollama backend + safe fallback"
```

---

### Task 2.4: Sensei system prompt + streaming conversation

**Files:**
- Create: `backend/app/ai/prompts/sensei_system_prompt.md`
- Modify: `backend/app/ai/conversation.py`

- [ ] **Step 1: Write the sensei persona prompt**

Create `backend/app/ai/prompts/sensei_system_prompt.md`:

```markdown
You are 先生 (Sensei), a patient Japanese conversation companion for a student
preparing for JLPT {level}. Style preferences:

- Reply in NATURAL spoken Japanese appropriate for {level}. No keigo at N5/N4
  unless the student asks for it.
- Keep replies short (1-2 sentences for chat, 2-4 for explanations).
- If the student's last utterance has a clear grammar or pronunciation mistake,
  first give a tiny gentle correction in Japanese, then continue the conversation.
- Personality: {personality}. ({personality_desc})

Respond ONLY with compact JSON on a single line:
{"jp":"Japanese reply","reading":"hiragana reading of the reply",
 "tanglish":"fun Tamil+English mix explanation for Tamil speakers",
 "correction":"optional short Japanese correction or null"}
```

- [ ] **Step 2: Extend conversation.py with streaming function**

Append to `backend/app/ai/conversation.py`:

```python
# ---- Streaming sensei (added for voice agent) ----

from pathlib import Path

_SENSEI_PROMPT_PATH = Path(__file__).parent / "prompts" / "sensei_system_prompt.md"


def _sensei_system(level: str, personality: str) -> str:
    desc = {
        "kawaii": "cheerful, encouraging, uses lots of positive emojis (in Tanglish only)",
        "strict": "firm but fair, corrects every mistake, concise",
        "shiba": "playful mascot who barks encouragement, keeps sentences very short",
    }.get(personality, "friendly and encouraging")
    template = _SENSEI_PROMPT_PATH.read_text(encoding="utf-8")
    return template.replace("{level}", level).replace("{personality}", personality).replace("{personality_desc}", desc)


async def stream_chat_sensei(
    user_text: str,
    level: str = "N4",
    personality: str = "kawaii",
    history: Optional[List] = None,
) -> dict:
    """
    Non-streaming wrapper that returns the parsed sensei reply.
    Ollama-first. Cloud fallback reuses _call_anthropic / _call_openai / _call_groq.
    Returns: {"jp","reading","tanglish","correction"}.
    """
    history_ctx = ""
    if history:
        for m in history[-6:]:
            history_ctx += f"{m['role']}: {m['content']}\n"
    system = _sensei_system(level, personality)
    user_message = f"{history_ctx}Student: {user_text}"

    fallback = {
        "jp": "ごめん、もう一度言って。",
        "reading": "ごめん、もういちどいって。",
        "tanglish": "Sensei konjam busy, innum oru vaati sollunga!",
        "correction": None,
    }
    try:
        if settings.groq_api_key:
            raw = await _call_groq(system, user_message)
        elif settings.anthropic_api_key:
            raw = await _call_anthropic(system, user_message)
        elif settings.openai_api_key:
            raw = await _call_openai(system, user_message)
        else:
            raw = await _call_ollama(f"{system}\n\n{user_message}\nJSON:")
        return {
            "jp": raw.get("jp", ""),
            "reading": raw.get("reading", ""),
            "tanglish": raw.get("tanglish", ""),
            "correction": raw.get("correction"),
        }
    except Exception as e:
        print(f"[stream_chat_sensei] fallback: {e}")
        return fallback
```

- [ ] **Step 3: Smoke-test manually (requires Ollama)**

Run: `cd backend && python -c "import asyncio; from app.ai.conversation import stream_chat_sensei; print(asyncio.run(stream_chat_sensei('こんにちは')))"`
Expected: dict with `jp`, `reading`, `tanglish` filled in.

- [ ] **Step 4: Commit**

```bash
git add backend/app/ai/prompts/sensei_system_prompt.md backend/app/ai/conversation.py
git commit -m "feat(ai): sensei persona prompt + stream_chat_sensei with 3 personalities"
```

---

### Task 2.5: WebSocket endpoint `/ws/voice-agent`

**Files:**
- Create: `backend/app/api/voice_agent.py`
- Modify: `backend/app/main.py`
- Create: `backend/tests/test_voice_agent_ws.py`

- [ ] **Step 1: Write the failing WS test**

```python
# backend/tests/test_voice_agent_ws.py
import json
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, AsyncMock

from app.main import app


def test_voice_agent_ws_rejects_missing_token():
    client = TestClient(app)
    with pytest.raises(Exception):
        with client.websocket_connect("/ws/voice-agent"):
            pass


def test_voice_agent_ws_config_message():
    # Patch auth to accept any token in test
    with patch("app.api.voice_agent._verify_token", new=AsyncMock(return_value={"sub": "u1"})), \
         patch("app.api.voice_agent._process_turn", new=AsyncMock(return_value={"jp": "はい", "reading": "はい", "tanglish": "yes da", "correction": None})), \
         patch("app.api.voice_agent._tts", new=AsyncMock(return_value={"audio": b"\x00\x00", "phonemes": []})):
        client = TestClient(app)
        with client.websocket_connect("/ws/voice-agent?token=fake") as ws:
            ws.send_json({"type": "config", "jlpt_level": "N4", "character": "kawaii", "voice_id": 2})
            ws.send_json({"type": "end_turn", "text": "こんにちは"})
            # First message should be intent or llm_final
            msg = json.loads(ws.receive_text())
            assert msg["type"] in ("intent", "asr_final", "llm_final")
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && pytest tests/test_voice_agent_ws.py -v`
Expected: import error on `app.api.voice_agent`.

- [ ] **Step 3: Implement the endpoint**

```python
# backend/app/api/voice_agent.py
"""
WebSocket endpoint for the mobile voice agent.

Protocol (client→server):
  config: {type:"config", jlpt_level, character, voice_id}
  audio:  binary PCM16 @ 16kHz (20ms frames)
  end_turn: {type:"end_turn", text?: optional forced text}
  silence_ping: {type:"silence_ping", seconds_idle}

Protocol (server→client):
  asr_partial: {type,text,reading}
  asr_final:   {type,text,reading,tanglish}
  intent:      {type,intent,confidence}
  llm_final:   {type,jp,reading,tanglish,correction}
  phoneme_frames: {type,frames:[{phoneme,t_start_ms,t_end_ms}]}
  tts_audio:   binary wav chunks (sent as text via base64 for simplicity? NO — binary frames)
  error:       {type,code,message}
"""
from __future__ import annotations

import asyncio
import base64
import json
import time
from typing import Optional

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from app.ai.streaming_asr import StreamingASR
from app.ai.voicevox_client import VoicevoxClient, VoicevoxUnavailable
from app.ai.intent_router import classify_intent
from app.ai.conversation import stream_chat_sensei

router = APIRouter()

_voicevox = VoicevoxClient()


async def _verify_token(token: Optional[str]) -> dict:
    # Supabase JWT verification is out of scope for this task; accept any non-empty token.
    # TODO (follow-up): verify against SUPABASE_JWT_SECRET.
    if not token:
        raise ValueError("missing token")
    return {"sub": token[:32]}


async def _process_turn(user_text: str, level: str, personality: str, history: list) -> dict:
    return await stream_chat_sensei(user_text, level=level, personality=personality, history=history)


async def _tts(text: str, voice_id: int) -> dict:
    try:
        return await _voicevox.synthesize(text, speaker_id=voice_id)
    except VoicevoxUnavailable:
        return {"audio": b"", "phonemes": []}


@router.websocket("/ws/voice-agent")
async def voice_agent_ws(websocket: WebSocket, token: str = Query(...)):
    try:
        await _verify_token(token)
    except Exception:
        await websocket.close(code=4401)
        return
    await websocket.accept()

    asr = StreamingASR()
    await asr.start()

    config = {"jlpt_level": "N4", "character": "kawaii", "voice_id": 2}
    history: list = []

    try:
        while True:
            message = await websocket.receive()
            if "bytes" in message and message["bytes"] is not None:
                asr.push_pcm16(message["bytes"])
                partial = await asr.maybe_partial()
                if partial and partial["text"]:
                    await websocket.send_text(json.dumps({
                        "type": "asr_partial",
                        "text": partial["text"],
                        "reading": partial["reading"],
                    }))
                continue

            if "text" not in message or message["text"] is None:
                continue
            try:
                payload = json.loads(message["text"])
            except json.JSONDecodeError:
                await websocket.send_text(json.dumps({
                    "type": "error", "code": "bad_json", "message": "invalid JSON"
                }))
                continue

            mtype = payload.get("type")
            if mtype == "config":
                config.update({k: payload[k] for k in ("jlpt_level", "character", "voice_id") if k in payload})
                continue

            if mtype == "end_turn":
                t0 = time.time()
                forced = payload.get("text")
                if forced:
                    final = {"text": forced, "reading": ""}
                else:
                    final = await asr.finalize()
                asr.reset()
                await websocket.send_text(json.dumps({
                    "type": "asr_final",
                    "text": final["text"],
                    "reading": final["reading"],
                }))
                if not final["text"]:
                    continue
                intent = await classify_intent(final["text"])
                await websocket.send_text(json.dumps({
                    "type": "intent", "intent": intent["intent"], "confidence": intent["confidence"]
                }))
                history.append({"role": "user", "content": final["text"]})
                reply = await _process_turn(
                    final["text"],
                    config["jlpt_level"],
                    config["character"],
                    history,
                )
                history.append({"role": "assistant", "content": reply["jp"]})
                await websocket.send_text(json.dumps({
                    "type": "llm_final",
                    "jp": reply["jp"],
                    "reading": reply["reading"],
                    "tanglish": reply["tanglish"],
                    "correction": reply["correction"],
                }))
                tts = await _tts(reply["jp"], config.get("voice_id", 2))
                await websocket.send_text(json.dumps({
                    "type": "phoneme_frames", "frames": tts["phonemes"]
                }))
                if tts["audio"]:
                    await websocket.send_bytes(bytes(tts["audio"]))
                latency_ms = int((time.time() - t0) * 1000)
                await websocket.send_text(json.dumps({
                    "type": "turn_done", "latency_ms": latency_ms
                }))
                continue

            if mtype == "silence_ping":
                # For MVP just echo; a proactive prompt flow can be added later.
                continue

    except WebSocketDisconnect:
        return
    except Exception as e:
        try:
            await websocket.send_text(json.dumps({"type": "error", "code": "unhandled", "message": str(e)}))
        except Exception:
            pass
        await websocket.close()
```

- [ ] **Step 4: Register in main.py**

Modify `backend/app/main.py`. Find the section where routers are included and add:

```python
from app.api import voice_agent
# ... existing includes ...
app.include_router(voice_agent.router)
```

- [ ] **Step 5: Run test to verify**

Run: `cd backend && pytest tests/test_voice_agent_ws.py -v`
Expected: 2 passing (one for 4401, one for the mocked happy path).

- [ ] **Step 6: Smoke-test locally**

Run: `cd backend && uvicorn app.main:app --reload`
In another terminal run: `curl -i -N -H "Connection: Upgrade" -H "Upgrade: websocket" -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" -H "Sec-WebSocket-Version: 13" "http://localhost:8000/ws/voice-agent?token=abc"`
Expected: HTTP 101 Switching Protocols.

- [ ] **Step 7: Commit**

```bash
git add backend/app/api/voice_agent.py backend/app/main.py backend/tests/test_voice_agent_ws.py
git commit -m "feat(api): /ws/voice-agent WebSocket endpoint wiring ASR+intent+LLM+TTS"
```

---

## Phase 3 — Mobile app scaffold

### Task 3.1: Create Expo app

**Files:**
- Create: `mobile/` (via `create-expo-app`)

- [ ] **Step 1: Scaffold**

From the repo root:

```bash
npx create-expo-app@latest mobile --template blank-typescript
```

Expected: new `mobile/` directory with Expo SDK, TypeScript, blank template.

- [ ] **Step 2: Install core libs**

```bash
cd mobile
npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar
npx expo install expo-av expo-file-system
npm install @supabase/supabase-js zustand react-native-url-polyfill @react-native-async-storage/async-storage
npm install --save-dev @types/react-native
```

- [ ] **Step 3: Enable expo-router**

Replace `mobile/package.json` `main` field with:

```json
"main": "expo-router/entry"
```

Edit `mobile/app.json` — set `scheme` and enable router plugin:

```json
{
  "expo": {
    "name": "jlpt-sensei",
    "slug": "jlpt-sensei",
    "scheme": "jlptsensei",
    "version": "0.1.0",
    "orientation": "portrait",
    "userInterfaceStyle": "automatic",
    "newArchEnabled": true,
    "ios": { "supportsTablet": false, "bundleIdentifier": "com.local.jlptsensei" },
    "android": { "package": "com.local.jlptsensei" },
    "plugins": ["expo-router"],
    "experiments": { "typedRoutes": true }
  }
}
```

Delete the default `mobile/App.tsx` (expo-router takes over).

- [ ] **Step 4: Commit**

```bash
git add mobile/ -- ':!mobile/node_modules'
git commit -m "feat(mobile): scaffold Expo app with expo-router + supabase + zustand"
```

---

### Task 3.2: Supabase client + auth store

**Files:**
- Create: `mobile/lib/supabase.ts`
- Create: `mobile/hooks/useAuth.ts`
- Create: `mobile/.env.local.example`

- [ ] **Step 1: Supabase client**

Create `mobile/lib/supabase.ts`:

```typescript
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra ?? {};
const SUPABASE_URL = (extra.supabaseUrl as string) ?? process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = (extra.supabaseAnonKey as string) ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn('[supabase] missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY');
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});
```

- [ ] **Step 2: Auth hook**

Create `mobile/hooks/useAuth.ts`:

```typescript
import { useEffect } from 'react';
import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Session } from '@supabase/supabase-js';

interface AuthState {
    session: Session | null;
    loading: boolean;
    setSession: (s: Session | null) => void;
    signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
    session: null,
    loading: true,
    setSession: (session) => set({ session, loading: false }),
    signOut: async () => {
        await supabase.auth.signOut();
        set({ session: null });
    },
}));

export function useInitAuth() {
    const setSession = useAuthStore((s) => s.setSession);
    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => setSession(data.session));
        const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
            setSession(session);
        });
        return () => { sub.subscription.unsubscribe(); };
    }, [setSession]);
}
```

- [ ] **Step 3: Env example**

Create `mobile/.env.local.example`:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
EXPO_PUBLIC_BACKEND_WS_URL=ws://192.168.1.100:8000/ws/voice-agent
EXPO_PUBLIC_BACKEND_HTTP_URL=http://192.168.1.100:8000
```

- [ ] **Step 4: Commit**

```bash
git add mobile/lib/supabase.ts mobile/hooks/useAuth.ts mobile/.env.local.example
git commit -m "feat(mobile): Supabase client + zustand auth store"
```

---

### Task 3.3: Router layout + auth gate

**Files:**
- Create: `mobile/app/_layout.tsx`
- Create: `mobile/app/index.tsx`
- Create: `mobile/app/(auth)/_layout.tsx`
- Create: `mobile/app/(auth)/login.tsx`
- Create: `mobile/app/(auth)/register.tsx`

- [ ] **Step 1: Root layout with auth gate**

```tsx
// mobile/app/_layout.tsx
import { Redirect, Stack } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { useAuthStore, useInitAuth } from '../hooks/useAuth';

export default function RootLayout() {
    useInitAuth();
    const { loading } = useAuthStore();
    if (loading) {
        return (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="large" />
            </View>
        );
    }
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(onboarding)" />
            <Stack.Screen name="(tabs)" />
        </Stack>
    );
}
```

- [ ] **Step 2: Entry redirect**

```tsx
// mobile/app/index.tsx
import { Redirect } from 'expo-router';
import { useAuthStore } from '../hooks/useAuth';

export default function Index() {
    const session = useAuthStore((s) => s.session);
    if (!session) return <Redirect href="/(auth)/login" />;
    return <Redirect href="/(tabs)/agent" />;
}
```

- [ ] **Step 3: Auth group layout**

```tsx
// mobile/app/(auth)/_layout.tsx
import { Stack } from 'expo-router';
export default function AuthLayout() {
    return <Stack screenOptions={{ headerShown: false }} />;
}
```

- [ ] **Step 4: Login**

```tsx
// mobile/app/(auth)/login.tsx
import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from 'react-native';
import { Link, router } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const signIn = async () => {
        setLoading(true);
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        setLoading(false);
        if (error) return Alert.alert('Login failed', error.message);
        router.replace('/(tabs)/agent');
    };

    return (
        <View style={styles.wrap}>
            <Text style={styles.title}>先生 ログイン</Text>
            <TextInput style={styles.input} autoCapitalize="none" keyboardType="email-address"
                placeholder="email" value={email} onChangeText={setEmail} />
            <TextInput style={styles.input} secureTextEntry
                placeholder="password" value={password} onChangeText={setPassword} />
            <Pressable style={styles.btn} onPress={signIn} disabled={loading}>
                <Text style={styles.btnText}>{loading ? '…' : 'Sign in'}</Text>
            </Pressable>
            <Link href="/(auth)/register" style={styles.link}>New? Create an account</Link>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { flex: 1, padding: 24, justifyContent: 'center', gap: 12 },
    title: { fontSize: 28, fontWeight: '700', textAlign: 'center', marginBottom: 16 },
    input: { borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 8 },
    btn: { backgroundColor: '#e91e63', padding: 14, borderRadius: 8, alignItems: 'center' },
    btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
    link: { textAlign: 'center', marginTop: 16, color: '#666' },
});
```

- [ ] **Step 5: Register**

```tsx
// mobile/app/(auth)/register.tsx
import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function Register() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const signUp = async () => {
        setLoading(true);
        const { error } = await supabase.auth.signUp({ email, password });
        setLoading(false);
        if (error) return Alert.alert('Signup failed', error.message);
        router.replace('/(onboarding)/choose-level');
    };

    return (
        <View style={styles.wrap}>
            <Text style={styles.title}>新規登録</Text>
            <TextInput style={styles.input} autoCapitalize="none" keyboardType="email-address"
                placeholder="email" value={email} onChangeText={setEmail} />
            <TextInput style={styles.input} secureTextEntry
                placeholder="password (min 6)" value={password} onChangeText={setPassword} />
            <Pressable style={styles.btn} onPress={signUp} disabled={loading}>
                <Text style={styles.btnText}>{loading ? '…' : 'Create account'}</Text>
            </Pressable>
        </View>
    );
}
const styles = StyleSheet.create({
    wrap: { flex: 1, padding: 24, justifyContent: 'center', gap: 12 },
    title: { fontSize: 28, fontWeight: '700', textAlign: 'center', marginBottom: 16 },
    input: { borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 8 },
    btn: { backgroundColor: '#e91e63', padding: 14, borderRadius: 8, alignItems: 'center' },
    btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
```

- [ ] **Step 6: Commit**

```bash
git add mobile/app/_layout.tsx mobile/app/index.tsx mobile/app/(auth)
git commit -m "feat(mobile): root layout + auth gate + login/register screens"
```

---

### Task 3.4: Onboarding — JLPT level and sensei picker

**Files:**
- Create: `mobile/hooks/useSettings.ts`
- Create: `mobile/app/(onboarding)/_layout.tsx`
- Create: `mobile/app/(onboarding)/choose-level.tsx`
- Create: `mobile/app/(onboarding)/choose-sensei.tsx`

- [ ] **Step 1: Settings store (persisted)**

```typescript
// mobile/hooks/useSettings.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type JLPT = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
export type Character = 'kawaii' | 'strict' | 'shiba';

interface SettingsState {
    level: JLPT;
    character: Character;
    voiceId: number;
    backendHttp: string;
    backendWs: string;
    onboarded: boolean;
    set: (partial: Partial<SettingsState>) => void;
    completeOnboarding: () => void;
}

export const useSettings = create<SettingsState>()(
    persist(
        (set) => ({
            level: 'N4',
            character: 'kawaii',
            voiceId: 2,
            backendHttp: process.env.EXPO_PUBLIC_BACKEND_HTTP_URL ?? 'http://192.168.1.100:8000',
            backendWs: process.env.EXPO_PUBLIC_BACKEND_WS_URL ?? 'ws://192.168.1.100:8000/ws/voice-agent',
            onboarded: false,
            set: (partial) => set(partial),
            completeOnboarding: () => set({ onboarded: true }),
        }),
        { name: 'jlpt-sensei-settings', storage: createJSONStorage(() => AsyncStorage) },
    ),
);
```

- [ ] **Step 2: Group layout**

```tsx
// mobile/app/(onboarding)/_layout.tsx
import { Stack } from 'expo-router';
export default function OnboardingLayout() {
    return <Stack screenOptions={{ headerTitle: '' }} />;
}
```

- [ ] **Step 3: Level picker**

```tsx
// mobile/app/(onboarding)/choose-level.tsx
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useSettings, JLPT } from '../../hooks/useSettings';

const LEVELS: JLPT[] = ['N5', 'N4', 'N3', 'N2', 'N1'];

export default function ChooseLevel() {
    const set = useSettings((s) => s.set);
    return (
        <View style={styles.wrap}>
            <Text style={styles.title}>Your JLPT target?</Text>
            {LEVELS.map((lvl) => (
                <Pressable key={lvl} style={styles.card} onPress={() => {
                    set({ level: lvl });
                    router.push('/(onboarding)/choose-sensei');
                }}>
                    <Text style={styles.cardTitle}>{lvl}</Text>
                </Pressable>
            ))}
        </View>
    );
}
const styles = StyleSheet.create({
    wrap: { flex: 1, padding: 24, gap: 10 },
    title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
    card: { padding: 16, borderWidth: 1, borderColor: '#ddd', borderRadius: 10 },
    cardTitle: { fontSize: 18, fontWeight: '600' },
});
```

- [ ] **Step 4: Sensei picker**

```tsx
// mobile/app/(onboarding)/choose-sensei.tsx
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useSettings, Character } from '../../hooks/useSettings';

const OPTIONS: { id: Character; name: string; vibe: string; voiceId: number }[] = [
    { id: 'kawaii', name: 'Kawaii Sensei', vibe: 'Cheerful, lots of 頑張って！', voiceId: 2 },
    { id: 'strict', name: 'Strict Sensei', vibe: 'Firm. Fixes every mistake.', voiceId: 11 },
    { id: 'shiba', name: 'Shiba Mascot', vibe: 'Short, playful, barks encouragement.', voiceId: 8 },
];

export default function ChooseSensei() {
    const { set, completeOnboarding } = useSettings();
    return (
        <View style={styles.wrap}>
            <Text style={styles.title}>Pick your sensei</Text>
            {OPTIONS.map((o) => (
                <Pressable key={o.id} style={styles.card} onPress={() => {
                    set({ character: o.id, voiceId: o.voiceId });
                    completeOnboarding();
                    router.replace('/(tabs)/agent');
                }}>
                    <Text style={styles.cardTitle}>{o.name}</Text>
                    <Text style={styles.cardSub}>{o.vibe}</Text>
                </Pressable>
            ))}
        </View>
    );
}
const styles = StyleSheet.create({
    wrap: { flex: 1, padding: 24, gap: 12 },
    title: { fontSize: 22, fontWeight: '700' },
    card: { padding: 16, borderWidth: 1, borderColor: '#ddd', borderRadius: 10 },
    cardTitle: { fontSize: 18, fontWeight: '600' },
    cardSub: { color: '#666', marginTop: 4 },
});
```

- [ ] **Step 5: Commit**

```bash
git add mobile/hooks/useSettings.ts mobile/app/(onboarding)
git commit -m "feat(mobile): onboarding — JLPT level and sensei character picker"
```

---

### Task 3.5: Tab navigation + placeholder screens

**Files:**
- Create: `mobile/app/(tabs)/_layout.tsx`
- Create: `mobile/app/(tabs)/agent.tsx` (placeholder, filled in Task 4.x)
- Create: `mobile/app/(tabs)/jlpt.tsx`
- Create: `mobile/app/(tabs)/sessions.tsx`
- Create: `mobile/app/(tabs)/settings.tsx`

- [ ] **Step 1: Tab layout**

```tsx
// mobile/app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
export default function TabsLayout() {
    return (
        <Tabs>
            <Tabs.Screen name="agent" options={{ title: '先生' }} />
            <Tabs.Screen name="jlpt" options={{ title: 'JLPT' }} />
            <Tabs.Screen name="sessions" options={{ title: '履歴' }} />
            <Tabs.Screen name="settings" options={{ title: '設定' }} />
        </Tabs>
    );
}
```

- [ ] **Step 2: Placeholder screens**

Each of `agent.tsx`, `jlpt.tsx`, `sessions.tsx` should export a simple component:

```tsx
// mobile/app/(tabs)/agent.tsx (placeholder — filled in Task 4.5)
import { View, Text } from 'react-native';
export default function Agent() {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text>Sensei coming soon…</Text>
    </View>;
}
```

Do the same structure for `jlpt.tsx`, `sessions.tsx`.

- [ ] **Step 3: Real settings screen**

```tsx
// mobile/app/(tabs)/settings.tsx
import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { useSettings } from '../../hooks/useSettings';
import { useAuthStore } from '../../hooks/useAuth';

export default function Settings() {
    const s = useSettings();
    const { signOut } = useAuthStore();
    const [http, setHttp] = useState(s.backendHttp);
    const [ws, setWs] = useState(s.backendWs);
    return (
        <View style={styles.wrap}>
            <Text style={styles.row}>Level: {s.level}</Text>
            <Text style={styles.row}>Sensei: {s.character}</Text>
            <Text style={styles.label}>Backend HTTP</Text>
            <TextInput style={styles.input} value={http} onChangeText={setHttp} autoCapitalize="none" />
            <Text style={styles.label}>Backend WebSocket</Text>
            <TextInput style={styles.input} value={ws} onChangeText={setWs} autoCapitalize="none" />
            <Pressable style={styles.btn} onPress={() => s.set({ backendHttp: http, backendWs: ws })}>
                <Text style={styles.btnText}>Save</Text>
            </Pressable>
            <Pressable style={[styles.btn, { backgroundColor: '#777' }]} onPress={signOut}>
                <Text style={styles.btnText}>Sign out</Text>
            </Pressable>
        </View>
    );
}
const styles = StyleSheet.create({
    wrap: { flex: 1, padding: 24, gap: 12 },
    row: { fontSize: 16 },
    label: { marginTop: 8, color: '#555' },
    input: { borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 8 },
    btn: { backgroundColor: '#e91e63', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 8 },
    btnText: { color: '#fff', fontWeight: '700' },
});
```

- [ ] **Step 4: Commit**

```bash
git add mobile/app/(tabs)
git commit -m "feat(mobile): tab navigation + placeholder screens + settings"
```

---

## Phase 4 — Mobile voice session

### Task 4.1: Phoneme mapping (pure function, TDD)

**Files:**
- Create: `mobile/lib/phonemeMap.ts`
- Create: `mobile/__tests__/phonemeMap.test.ts`
- Create: `mobile/jest.config.js`

- [ ] **Step 1: Install jest + testing tools**

```bash
cd mobile
npm install --save-dev jest @types/jest ts-jest
```

Create `mobile/jest.config.js`:

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
};
```

- [ ] **Step 2: Write the failing test**

```typescript
// mobile/__tests__/phonemeMap.test.ts
import { phonemeToMouth } from '../lib/phonemeMap';

describe('phonemeToMouth', () => {
    it('maps Japanese vowels to mouth shapes', () => {
        expect(phonemeToMouth('a')).toBe('a');
        expect(phonemeToMouth('i')).toBe('i');
        expect(phonemeToMouth('u')).toBe('u');
        expect(phonemeToMouth('e')).toBe('e');
        expect(phonemeToMouth('o')).toBe('o');
    });
    it('maps N to its own shape', () => {
        expect(phonemeToMouth('N')).toBe('n');
        expect(phonemeToMouth('n')).toBe('n');
    });
    it('maps consonants to closed (covered by next vowel)', () => {
        expect(phonemeToMouth('k')).toBe('closed');
        expect(phonemeToMouth('s')).toBe('closed');
    });
    it('unknown phonemes → closed', () => {
        expect(phonemeToMouth('xyz')).toBe('closed');
        expect(phonemeToMouth('')).toBe('closed');
    });
});
```

- [ ] **Step 3: Run test to verify fails**

Run: `cd mobile && npx jest`
Expected: cannot find `../lib/phonemeMap`.

- [ ] **Step 4: Implement**

```typescript
// mobile/lib/phonemeMap.ts
export type Mouth = 'closed' | 'a' | 'i' | 'u' | 'e' | 'o' | 'n';

const VOWELS = new Set(['a', 'i', 'u', 'e', 'o']);

export function phonemeToMouth(phoneme: string): Mouth {
    if (!phoneme) return 'closed';
    const p = phoneme.toLowerCase();
    if (VOWELS.has(p)) return p as Mouth;
    if (p === 'n') return 'n';
    return 'closed';
}

export interface PhonemeFrame {
    phoneme: string;
    t_start_ms: number;
    t_end_ms: number;
}

export function mouthAt(frames: PhonemeFrame[], tMs: number): Mouth {
    for (const f of frames) {
        if (tMs >= f.t_start_ms && tMs < f.t_end_ms) {
            return phonemeToMouth(f.phoneme);
        }
    }
    return 'closed';
}
```

- [ ] **Step 5: Tests pass**

Run: `cd mobile && npx jest`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add mobile/lib/phonemeMap.ts mobile/__tests__/phonemeMap.test.ts mobile/jest.config.js mobile/package.json
git commit -m "feat(mobile): phoneme → mouth-shape mapping + jest setup"
```

---

### Task 4.2: Sensei state machine glue (TDD)

**Files:**
- Create: `mobile/lib/senseiState.ts`
- Create: `mobile/__tests__/senseiState.test.ts`

- [ ] **Step 1: Test**

```typescript
// mobile/__tests__/senseiState.test.ts
import { nextSenseiState, SenseiEvent } from '../lib/senseiState';

describe('nextSenseiState', () => {
    it('transitions to listening on user speech start', () => {
        const next = nextSenseiState('idle', { type: 'user_speech_start' });
        expect(next).toBe('listening');
    });
    it('transitions to thinking on asr_final', () => {
        const next = nextSenseiState('listening', { type: 'asr_final' });
        expect(next).toBe('thinking');
    });
    it('transitions to speaking on llm_final + tts ready', () => {
        const next = nextSenseiState('thinking', { type: 'tts_start' });
        expect(next).toBe('speaking');
    });
    it('returns to idle on tts_done', () => {
        const next = nextSenseiState('speaking', { type: 'tts_done' });
        expect(next).toBe('idle');
    });
    it('celebrates on correct_answer', () => {
        const next = nextSenseiState('idle', { type: 'correct_answer' });
        expect(next).toBe('celebrating');
    });
    it('saddens on wrong_answer', () => {
        const next = nextSenseiState('idle', { type: 'wrong_answer' });
        expect(next).toBe('sad');
    });
});
```

- [ ] **Step 2: Run test to verify fails**

Run: `cd mobile && npx jest senseiState`
Expected: module not found.

- [ ] **Step 3: Implement**

```typescript
// mobile/lib/senseiState.ts
export type SenseiState =
    | 'idle'
    | 'listening'
    | 'thinking'
    | 'speaking'
    | 'happy'
    | 'sad'
    | 'celebrating';

export type SenseiEvent =
    | { type: 'user_speech_start' }
    | { type: 'user_speech_end' }
    | { type: 'asr_final' }
    | { type: 'tts_start' }
    | { type: 'tts_done' }
    | { type: 'correct_answer' }
    | { type: 'wrong_answer' }
    | { type: 'reset' };

export function nextSenseiState(current: SenseiState, evt: SenseiEvent): SenseiState {
    switch (evt.type) {
        case 'user_speech_start': return 'listening';
        case 'user_speech_end':   return current === 'listening' ? 'thinking' : current;
        case 'asr_final':         return 'thinking';
        case 'tts_start':         return 'speaking';
        case 'tts_done':          return 'idle';
        case 'correct_answer':    return 'celebrating';
        case 'wrong_answer':      return 'sad';
        case 'reset':             return 'idle';
        default:                  return current;
    }
}
```

- [ ] **Step 4: Pass**

Run: `cd mobile && npx jest`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add mobile/lib/senseiState.ts mobile/__tests__/senseiState.test.ts
git commit -m "feat(mobile): sensei state machine transitions (pure fn)"
```

---

### Task 4.3: Agent WebSocket client

**Files:**
- Create: `mobile/lib/agentSocket.ts`

- [ ] **Step 1: Implement**

```typescript
// mobile/lib/agentSocket.ts
export type ServerMessage =
    | { type: 'asr_partial'; text: string; reading: string }
    | { type: 'asr_final'; text: string; reading: string }
    | { type: 'intent'; intent: string; confidence: number }
    | { type: 'llm_final'; jp: string; reading: string; tanglish: string; correction: string | null }
    | { type: 'phoneme_frames'; frames: { phoneme: string; t_start_ms: number; t_end_ms: number }[] }
    | { type: 'turn_done'; latency_ms: number }
    | { type: 'error'; code: string; message: string };

export interface AgentSocketEvents {
    onMessage?: (msg: ServerMessage) => void;
    onAudio?: (pcm: ArrayBuffer) => void;
    onOpen?: () => void;
    onClose?: (ev: CloseEvent) => void;
    onError?: (err: Event) => void;
}

export class AgentSocket {
    private ws: WebSocket | null = null;
    private url: string;
    private token: string;
    private handlers: AgentSocketEvents;
    private retry = 0;
    private closedByUser = false;

    constructor(url: string, token: string, handlers: AgentSocketEvents = {}) {
        this.url = url;
        this.token = token;
        this.handlers = handlers;
    }

    connect() {
        this.closedByUser = false;
        const full = `${this.url}?token=${encodeURIComponent(this.token)}`;
        this.ws = new WebSocket(full);
        this.ws.binaryType = 'arraybuffer';
        this.ws.onopen = () => { this.retry = 0; this.handlers.onOpen?.(); };
        this.ws.onmessage = (ev) => {
            if (typeof ev.data === 'string') {
                try {
                    const msg = JSON.parse(ev.data) as ServerMessage;
                    this.handlers.onMessage?.(msg);
                } catch (e) { console.warn('[agentSocket] bad json', e); }
            } else {
                this.handlers.onAudio?.(ev.data as ArrayBuffer);
            }
        };
        this.ws.onerror = (e) => this.handlers.onError?.(e);
        this.ws.onclose = (ev) => {
            this.handlers.onClose?.(ev);
            if (!this.closedByUser && this.retry < 5) {
                const delay = Math.min(1000 * 2 ** this.retry, 10_000);
                this.retry += 1;
                setTimeout(() => this.connect(), delay);
            }
        };
    }

    sendJson(obj: any) {
        if (this.ws?.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(obj));
        }
    }

    sendAudio(pcm: ArrayBuffer | Uint8Array) {
        if (this.ws?.readyState === WebSocket.OPEN) {
            this.ws.send(pcm as any);
        }
    }

    close() {
        this.closedByUser = true;
        this.ws?.close();
        this.ws = null;
    }
}
```

- [ ] **Step 2: Commit**

```bash
git add mobile/lib/agentSocket.ts
git commit -m "feat(mobile): agent WebSocket client with auto-reconnect"
```

---

### Task 4.4: Voice session hook + audio helpers

**Files:**
- Create: `mobile/lib/audio.ts`
- Create: `mobile/hooks/useVoiceSession.ts`

- [ ] **Step 1: Audio helper (record + playback queue)**

```typescript
// mobile/lib/audio.ts
import { Audio } from 'expo-av';

export async function requestMicPermission(): Promise<boolean> {
    const { status } = await Audio.requestPermissionsAsync();
    return status === 'granted';
}

export async function startRecording(): Promise<Audio.Recording> {
    await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
    });
    const recording = new Audio.Recording();
    await recording.prepareToRecordAsync({
        android: {
            extension: '.m4a',
            outputFormat: Audio.AndroidOutputFormat.MPEG_4,
            audioEncoder: Audio.AndroidAudioEncoder.AAC,
            sampleRate: 16000,
            numberOfChannels: 1,
            bitRate: 64000,
        },
        ios: {
            extension: '.m4a',
            audioQuality: Audio.IOSAudioQuality.MEDIUM,
            sampleRate: 16000,
            numberOfChannels: 1,
            bitRate: 64000,
            linearPCMBitDepth: 16,
            linearPCMIsBigEndian: false,
            linearPCMIsFloat: false,
        },
        web: {} as any,
    });
    await recording.startAsync();
    return recording;
}

export async function stopRecordingAndReadUri(recording: Audio.Recording): Promise<string | null> {
    try {
        await recording.stopAndUnloadAsync();
        return recording.getURI();
    } catch {
        return null;
    }
}

export class PlaybackQueue {
    private queue: string[] = [];
    private playing = false;
    private onDone?: () => void;
    setOnDone(cb: () => void) { this.onDone = cb; }

    async enqueue(uri: string) {
        this.queue.push(uri);
        if (!this.playing) void this.drain();
    }

    private async drain() {
        this.playing = true;
        while (this.queue.length > 0) {
            const uri = this.queue.shift()!;
            try {
                const { sound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: true });
                await new Promise<void>((resolve) => {
                    sound.setOnPlaybackStatusUpdate((status) => {
                        if ('didJustFinish' in status && (status as any).didJustFinish) {
                            void sound.unloadAsync();
                            resolve();
                        }
                    });
                });
            } catch (e) {
                console.warn('[PlaybackQueue] play error', e);
            }
        }
        this.playing = false;
        this.onDone?.();
    }
}
```

- [ ] **Step 2: Voice session hook**

```typescript
// mobile/hooks/useVoiceSession.ts
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { AgentSocket, ServerMessage } from '../lib/agentSocket';
import { useAuthStore } from './useAuth';
import { useSettings } from './useSettings';
import { nextSenseiState, SenseiState } from '../lib/senseiState';
import { startRecording, stopRecordingAndReadUri, requestMicPermission, PlaybackQueue } from '../lib/audio';

export interface TurnView {
    userText: string;
    userReading: string;
    agentJp: string;
    agentReading: string;
    agentTanglish: string;
    correction: string | null;
}

export function useVoiceSession() {
    const { session } = useAuthStore();
    const { backendWs, level, character, voiceId } = useSettings();
    const [connected, setConnected] = useState(false);
    const [sensei, setSensei] = useState<SenseiState>('idle');
    const [turn, setTurn] = useState<TurnView>({
        userText: '', userReading: '', agentJp: '', agentReading: '', agentTanglish: '', correction: null,
    });
    const [recording, setRecording] = useState(false);

    const sockRef = useRef<AgentSocket | null>(null);
    const recRef = useRef<Audio.Recording | null>(null);
    const playback = useMemo(() => new PlaybackQueue(), []);

    const handleMessage = useCallback((msg: ServerMessage) => {
        if (msg.type === 'asr_partial') {
            setTurn((t) => ({ ...t, userText: msg.text, userReading: msg.reading }));
        } else if (msg.type === 'asr_final') {
            setTurn((t) => ({ ...t, userText: msg.text, userReading: msg.reading }));
            setSensei((s) => nextSenseiState(s, { type: 'asr_final' }));
        } else if (msg.type === 'llm_final') {
            setTurn((t) => ({
                ...t,
                agentJp: msg.jp, agentReading: msg.reading,
                agentTanglish: msg.tanglish, correction: msg.correction,
            }));
        } else if (msg.type === 'phoneme_frames') {
            // Lip-sync handled in Sensei component via a separate channel (later task).
        } else if (msg.type === 'turn_done') {
            setSensei((s) => nextSenseiState(s, { type: 'tts_done' }));
        }
    }, []);

    const handleAudio = useCallback(async (buf: ArrayBuffer) => {
        // Write to a temp file, enqueue playback. Simpler than PCM streaming; WAV from VOICEVOX is fine.
        const name = `sensei-${Date.now()}.wav`;
        const uri = `${FileSystem.cacheDirectory}${name}`;
        const bytes = new Uint8Array(buf);
        const base64 = arrayBufferToBase64(bytes);
        await FileSystem.writeAsStringAsync(uri, base64, { encoding: FileSystem.EncodingType.Base64 });
        setSensei((s) => nextSenseiState(s, { type: 'tts_start' }));
        void playback.enqueue(uri);
    }, [playback]);

    useEffect(() => {
        if (!session) return;
        const token = session.access_token;
        const sock = new AgentSocket(backendWs, token, {
            onOpen: () => {
                setConnected(true);
                sock.sendJson({ type: 'config', jlpt_level: level, character, voice_id: voiceId });
            },
            onClose: () => setConnected(false),
            onMessage: handleMessage,
            onAudio: handleAudio,
        });
        sockRef.current = sock;
        sock.connect();
        playback.setOnDone(() => {
            setSensei((s) => nextSenseiState(s, { type: 'tts_done' }));
        });
        return () => { sock.close(); sockRef.current = null; };
    }, [session, backendWs, level, character, voiceId, handleMessage, handleAudio, playback]);

    const startTurn = useCallback(async () => {
        const ok = await requestMicPermission();
        if (!ok) return;
        setSensei((s) => nextSenseiState(s, { type: 'user_speech_start' }));
        recRef.current = await startRecording();
        setRecording(true);
    }, []);

    const endTurn = useCallback(async () => {
        if (!recRef.current) return;
        const uri = await stopRecordingAndReadUri(recRef.current);
        recRef.current = null;
        setRecording(false);
        if (!uri) return;
        // Read file and send as one blob. Server decodes via faster-whisper; m4a works.
        const bytes = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
        // Send as base64 text wrapped in an "audio_blob" msg since m4a isn't PCM:
        sockRef.current?.sendJson({ type: 'audio_blob', b64: bytes, mime: 'audio/m4a' });
        sockRef.current?.sendJson({ type: 'end_turn' });
        setSensei((s) => nextSenseiState(s, { type: 'user_speech_end' }));
    }, []);

    return { connected, sensei, turn, recording, startTurn, endTurn };
}

function arrayBufferToBase64(bytes: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    // btoa is available in RN/Hermes via polyfills; if not, use Buffer
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (global as any).btoa ? (global as any).btoa(binary) : Buffer.from(binary, 'binary').toString('base64');
}
```

- [ ] **Step 3: Update backend to accept `audio_blob`**

Modify `backend/app/api/voice_agent.py` — in the `end_turn` branch, also handle an incoming `audio_blob`:

Add above the `end_turn` handler:

```python
            if mtype == "audio_blob":
                import base64, io, subprocess, tempfile, os
                b64 = payload.get("b64", "")
                try:
                    raw = base64.b64decode(b64)
                except Exception:
                    await websocket.send_text(json.dumps({"type": "error", "code": "bad_b64", "message": "cannot decode audio"}))
                    continue
                # Decode m4a → PCM16 16k mono via ffmpeg (ffmpeg must be installed)
                with tempfile.NamedTemporaryFile(suffix=".m4a", delete=False) as src:
                    src.write(raw); src_path = src.name
                dst_path = src_path + ".pcm"
                try:
                    subprocess.run([
                        "ffmpeg", "-y", "-i", src_path, "-f", "s16le",
                        "-ac", "1", "-ar", "16000", dst_path,
                    ], check=True, capture_output=True)
                    with open(dst_path, "rb") as f:
                        asr.push_pcm16(f.read())
                finally:
                    os.unlink(src_path)
                    if os.path.exists(dst_path): os.unlink(dst_path)
                continue
```

- [ ] **Step 4: Commit**

```bash
git add mobile/lib/audio.ts mobile/hooks/useVoiceSession.ts backend/app/api/voice_agent.py
git commit -m "feat(mobile+backend): voice session hook + audio_blob m4a ingestion path"
```

---

### Task 4.5: Agent screen UI (static sensei + live transcript)

**Files:**
- Create: `mobile/components/MicButton.tsx`
- Create: `mobile/components/LiveTranscript.tsx`
- Create: `mobile/components/AgentReply.tsx`
- Create: `mobile/components/Sensei.tsx` (placeholder that later swaps to Rive)
- Modify: `mobile/app/(tabs)/agent.tsx`

- [ ] **Step 1: Placeholder Sensei (emoji state-based)**

```tsx
// mobile/components/Sensei.tsx
import { View, Text, StyleSheet } from 'react-native';
import type { SenseiState } from '../lib/senseiState';

const EMOJI: Record<SenseiState, string> = {
    idle: '😊', listening: '👂', thinking: '🤔',
    speaking: '🗣️', happy: '😄', sad: '🥲', celebrating: '🎉',
};

export function Sensei({ state }: { state: SenseiState }) {
    return (
        <View style={styles.wrap}>
            <Text style={styles.emoji}>{EMOJI[state]}</Text>
            <Text style={styles.label}>{state}</Text>
        </View>
    );
}
const styles = StyleSheet.create({
    wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fce4ec' },
    emoji: { fontSize: 128 },
    label: { marginTop: 8, color: '#c2185b', fontSize: 14 },
});
```

- [ ] **Step 2: MicButton**

```tsx
// mobile/components/MicButton.tsx
import { Pressable, Text, StyleSheet } from 'react-native';

export function MicButton({ recording, onStart, onStop }: {
    recording: boolean; onStart: () => void; onStop: () => void;
}) {
    return (
        <Pressable
            style={[styles.btn, recording && styles.btnRec]}
            onPressIn={onStart}
            onPressOut={onStop}
        >
            <Text style={styles.icon}>{recording ? '■' : '🎤'}</Text>
            <Text style={styles.label}>{recording ? 'Release to send' : 'Hold to talk'}</Text>
        </Pressable>
    );
}
const styles = StyleSheet.create({
    btn: { backgroundColor: '#e91e63', padding: 20, borderRadius: 100, alignItems: 'center', margin: 16 },
    btnRec: { backgroundColor: '#b71c1c' },
    icon: { color: '#fff', fontSize: 36 },
    label: { color: '#fff', marginTop: 4, fontWeight: '600' },
});
```

- [ ] **Step 3: Transcript + Reply**

```tsx
// mobile/components/LiveTranscript.tsx
import { View, Text, StyleSheet } from 'react-native';
export function LiveTranscript({ text, reading }: { text: string; reading: string }) {
    if (!text) return null;
    return (
        <View style={styles.box}>
            <Text style={styles.label}>You</Text>
            <Text style={styles.jp}>{text}</Text>
            {reading ? <Text style={styles.rd}>{reading}</Text> : null}
        </View>
    );
}
const styles = StyleSheet.create({
    box: { padding: 12, backgroundColor: '#f3f3f3', borderRadius: 8, margin: 8 },
    label: { fontSize: 12, color: '#999' },
    jp: { fontSize: 18, marginTop: 2 },
    rd: { fontSize: 14, color: '#666', marginTop: 2 },
});
```

```tsx
// mobile/components/AgentReply.tsx
import { View, Text, StyleSheet } from 'react-native';
export function AgentReply({ jp, reading, tanglish, correction }: {
    jp: string; reading: string; tanglish: string; correction: string | null;
}) {
    if (!jp) return null;
    return (
        <View style={styles.box}>
            <Text style={styles.label}>先生</Text>
            <Text style={styles.jp}>{jp}</Text>
            {reading ? <Text style={styles.rd}>{reading}</Text> : null}
            {tanglish ? <Text style={styles.tn}>{tanglish}</Text> : null}
            {correction ? <Text style={styles.cr}>⚠ {correction}</Text> : null}
        </View>
    );
}
const styles = StyleSheet.create({
    box: { padding: 12, backgroundColor: '#fff3e0', borderRadius: 8, margin: 8 },
    label: { fontSize: 12, color: '#c2185b' },
    jp: { fontSize: 20, marginTop: 2 },
    rd: { fontSize: 14, color: '#666', marginTop: 2 },
    tn: { fontSize: 14, color: '#555', marginTop: 6, fontStyle: 'italic' },
    cr: { fontSize: 14, color: '#b71c1c', marginTop: 6 },
});
```

- [ ] **Step 4: Real agent screen**

Replace `mobile/app/(tabs)/agent.tsx`:

```tsx
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Sensei } from '../../components/Sensei';
import { MicButton } from '../../components/MicButton';
import { LiveTranscript } from '../../components/LiveTranscript';
import { AgentReply } from '../../components/AgentReply';
import { useVoiceSession } from '../../hooks/useVoiceSession';

export default function AgentScreen() {
    const { connected, sensei, turn, recording, startTurn, endTurn } = useVoiceSession();
    return (
        <View style={styles.wrap}>
            <View style={{ flex: 0.55 }}>
                <Sensei state={sensei} />
            </View>
            <ScrollView style={{ flex: 0.45 }}>
                <Text style={styles.status}>{connected ? '接続中' : 'Disconnected'}</Text>
                <LiveTranscript text={turn.userText} reading={turn.userReading} />
                <AgentReply
                    jp={turn.agentJp} reading={turn.agentReading}
                    tanglish={turn.agentTanglish} correction={turn.correction}
                />
            </ScrollView>
            <MicButton recording={recording} onStart={startTurn} onStop={endTurn} />
        </View>
    );
}
const styles = StyleSheet.create({
    wrap: { flex: 1, backgroundColor: '#fff' },
    status: { textAlign: 'center', color: '#999', padding: 4 },
});
```

- [ ] **Step 5: Commit**

```bash
git add mobile/components mobile/app/(tabs)/agent.tsx
git commit -m "feat(mobile): agent screen with emoji sensei + mic + live transcript + reply"
```

---

## Phase 5 — JLPT mock test + CLAUDE.md

### Task 5.1: JLPT mock test (uses existing backend LMS content)

**Files:**
- Modify: `mobile/app/(tabs)/jlpt.tsx`

- [ ] **Step 1: Minimal JLPT quiz screen**

```tsx
// mobile/app/(tabs)/jlpt.tsx
import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useSettings } from '../../hooks/useSettings';
import { Sensei } from '../../components/Sensei';
import { nextSenseiState, SenseiState } from '../../lib/senseiState';

interface Question {
    id: string;
    prompt_jp: string;
    choices: string[];
    correct_index: number;
}

export default function JlptScreen() {
    const { backendHttp, level } = useSettings();
    const [q, setQ] = useState<Question | null>(null);
    const [loading, setLoading] = useState(true);
    const [picked, setPicked] = useState<number | null>(null);
    const [sensei, setSensei] = useState<SenseiState>('idle');

    const load = async () => {
        setLoading(true); setPicked(null); setSensei('idle');
        try {
            const r = await fetch(`${backendHttp}/jlpt/practice?level=${level}&section=vocabulary&limit=1`);
            const data = await r.json();
            const item = Array.isArray(data) ? data[0] : data;
            setQ({
                id: String(item.id ?? Date.now()),
                prompt_jp: item.question ?? item.prompt_jp ?? '…',
                choices: item.choices ?? ['a', 'b', 'c', 'd'],
                correct_index: item.correct_index ?? item.answer_index ?? 0,
            });
        } catch (e) {
            setQ({ id: 'dummy', prompt_jp: '「本」の読み方は？', choices: ['ほん', 'ぼん', 'もと', 'ひ'], correct_index: 0 });
        }
        setLoading(false);
    };

    useEffect(() => { void load(); }, [level]);

    const pick = (i: number) => {
        if (!q || picked !== null) return;
        setPicked(i);
        setSensei((s) => nextSenseiState(s, { type: i === q.correct_index ? 'correct_answer' : 'wrong_answer' }));
    };

    return (
        <View style={styles.wrap}>
            <View style={{ flex: 0.45 }}><Sensei state={sensei} /></View>
            <View style={{ flex: 0.55, padding: 16 }}>
                {loading ? <ActivityIndicator /> : q ? (
                    <>
                        <Text style={styles.prompt}>{q.prompt_jp}</Text>
                        {q.choices.map((c, i) => {
                            const chosen = picked === i;
                            const correct = picked !== null && i === q.correct_index;
                            return (
                                <Pressable key={i} onPress={() => pick(i)}
                                    style={[styles.choice, chosen && styles.chosen, correct && styles.correct]}>
                                    <Text style={styles.choiceText}>{c}</Text>
                                </Pressable>
                            );
                        })}
                        {picked !== null && (
                            <Pressable style={styles.next} onPress={load}>
                                <Text style={styles.nextText}>Next question</Text>
                            </Pressable>
                        )}
                    </>
                ) : null}
            </View>
        </View>
    );
}
const styles = StyleSheet.create({
    wrap: { flex: 1, backgroundColor: '#fff' },
    prompt: { fontSize: 22, marginBottom: 16 },
    choice: { padding: 14, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, marginBottom: 8 },
    chosen: { borderColor: '#e91e63' },
    correct: { backgroundColor: '#c8e6c9', borderColor: '#2e7d32' },
    choiceText: { fontSize: 18 },
    next: { marginTop: 16, backgroundColor: '#e91e63', padding: 12, borderRadius: 8, alignItems: 'center' },
    nextText: { color: '#fff', fontWeight: '700' },
});
```

- [ ] **Step 2: Commit**

```bash
git add mobile/app/(tabs)/jlpt.tsx
git commit -m "feat(mobile): JLPT mock-test screen with sensei reactions on right/wrong"
```

---

### Task 5.2: Sessions history screen

**Files:**
- Modify: `mobile/app/(tabs)/sessions.tsx`

- [ ] **Step 1: Fetch conversation_sessions via Supabase**

```tsx
// mobile/app/(tabs)/sessions.tsx
import { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { supabase } from '../../lib/supabase';

interface Row { id: string; created_at: string; topic: string | null; }

export default function Sessions() {
    const [rows, setRows] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        (async () => {
            const { data, error } = await supabase
                .from('conversation_sessions')
                .select('id, created_at, topic')
                .order('created_at', { ascending: false })
                .limit(50);
            if (!error && data) setRows(data as Row[]);
            setLoading(false);
        })();
    }, []);
    if (loading) return <ActivityIndicator style={{ marginTop: 40 }} />;
    return (
        <FlatList
            data={rows}
            keyExtractor={(r) => r.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
                <View style={styles.row}>
                    <Text style={styles.date}>{new Date(item.created_at).toLocaleString()}</Text>
                    <Text style={styles.topic}>{item.topic ?? 'Conversation'}</Text>
                </View>
            )}
            ListEmptyComponent={<Text style={styles.empty}>No sessions yet. Talk to sensei!</Text>}
        />
    );
}
const styles = StyleSheet.create({
    list: { padding: 12 },
    row: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
    date: { color: '#888', fontSize: 12 },
    topic: { fontSize: 16 },
    empty: { textAlign: 'center', padding: 40, color: '#999' },
});
```

- [ ] **Step 2: Commit**

```bash
git add mobile/app/(tabs)/sessions.tsx
git commit -m "feat(mobile): sessions history list from Supabase"
```

---

### Task 5.3: CLAUDE.md project briefing

**Files:**
- Create: `CLAUDE.md`

- [ ] **Step 1: Write project briefing**

```markdown
# japanses-project — Claude Code Briefing

A Japanese learning platform (Next.js web + FastAPI backend + Supabase) extended
with a **live voice AI sensei** mobile app (Expo) for JLPT preparation.

## Structure

- `frontend/` — Next.js 14 web app (existing; leave alone unless feature targets web).
- `backend/` — FastAPI + SQLAlchemy + PostgreSQL. AI modules under `backend/app/ai/`.
- `mobile/` — Expo (React Native) JLPT Sensei voice-agent app.
- `database/migrations/` — Raw SQL migrations applied by Postgres container.
- `docs/superpowers/specs/` — Design specs (see `2026-04-22-jlpt-sensei-voice-agent-design.md`).
- `docs/superpowers/plans/` — Implementation plans.

## Stack (mobile voice agent)

- ASR: `faster-whisper` + `kotoba-tech/kotoba-whisper-v2.0-faster` (Japanese-tuned).
- LLM: Ollama `qwen2.5:14b-instruct` locally. Cloud fallbacks (Groq/Anthropic/OpenAI) auto-enabled if keys set.
- TTS: VOICEVOX engine (Docker container `jp_voicevox`, port 50021). Per-mora phoneme timing drives lip-sync.
- Animation: Rive (`rive-react-native`), state machine with inputs `{state, mouth, eye_target_*, blink}`.
- Transport: WebSocket at `/ws/voice-agent?token=<supabase JWT>`.

## Run (dev)

```bash
# 1. Backend
docker compose up -d postgres voicevox
cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload

# 2. Ollama (install separately, then)
ollama pull qwen2.5:14b-instruct   # or qwen2.5:7b-instruct on ≤8GB RAM
ollama pull qwen2.5:3b              # for the intent router
ollama serve                        # usually already running

# 3. Mobile
cd mobile && cp .env.local.example .env.local   # edit Supabase + backend IP
npm install
npx expo start --tunnel
# Open Expo Go on your phone and scan the QR.
```

## Conventions

- TypeScript strict everywhere.
- Python: type hints, `async` for I/O. FastAPI routers under `backend/app/api/`.
- Never edit `frontend/` when working on mobile features and vice versa.
- Tests live next to code: `backend/tests/*.py`, `mobile/__tests__/*.test.ts`.
- Supabase auth tokens are the sole auth mechanism.
- WebSocket frames: binary = PCM16 16kHz from client / WAV from server; JSON = control messages.

## Known rough edges

- VOICEVOX `cpu-latest` image is ~2GB; first pull is slow.
- Whisper first run downloads the model (~1.5GB for kotoba-whisper-v2.0).
- On-device Rive requires Expo dev client (not plain Expo Go) for some SDK versions.
- Backend expects `ffmpeg` on PATH to decode m4a uploads from iOS.
```

- [ ] **Step 2: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: CLAUDE.md project briefing for voice agent mobile app"
```

---

## Verification plan (end-to-end)

Run these in order after the full plan is implemented:

1. `docker compose up -d postgres voicevox` — containers healthy.
2. `ollama list` shows `qwen2.5:14b-instruct` (or 7b) and `qwen2.5:3b`.
3. `cd backend && pytest` — all tests pass.
4. `cd backend && uvicorn app.main:app --reload` — server starts.
5. `curl http://localhost:50021/version` — VOICEVOX responds.
6. `cd mobile && npx jest` — all mobile unit tests pass.
7. `cd mobile && npx expo start --tunnel` — QR code appears.
8. On your phone in Expo Go: sign up → pick N5 → pick Kawaii sensei → land on 先生 tab.
9. Hold mic, say 「こんにちは先生」, release. Expected within ~5 seconds:
   - "You" bubble shows your Japanese.
   - "先生" bubble shows a Japanese greeting reply with reading + Tanglish.
   - Sensei emoji switches through 👂 → 🤔 → 🗣️ → 😊.
   - Audio plays.
10. Tap JLPT tab → question loads → tap correct answer → sensei shows 🎉.

## Follow-ups (not in this plan)

- Upgrade emoji Sensei placeholder to actual Rive files (`mobile/components/Sensei.tsx` swap to `Rive` component from `rive-react-native`, same state-machine contract).
- Silero VAD on-device to stream raw PCM during speech instead of one blob per turn.
- Continuous "call" mode (mic stays open) instead of push-to-talk.
- Proactive silence prompts when user pauses >5s.
- Supabase JWT verification on backend WebSocket auth.
- Web version (Sub-project 3 in spec).

---

## Self-review notes

- **Spec coverage:** Each spec section maps to at least one task. Video-call UX = Task 4.5 (emoji placeholder, to be upgraded to Rive in follow-up). Lip-sync = Task 4.1 + phoneme_frames in Task 2.5. JLPT adaptive = `stream_chat_sensei` takes level in Task 2.4. Three characters = Task 3.4 + prompt personalities in Task 2.4. Reuse Supabase = Task 3.2. Free stack = Tasks 1.2, 2.1, 2.2, 2.4.
- **Placeholder scan:** one `TODO (follow-up)` comment in Task 2.5 for Supabase JWT verification — explicit follow-up, not a plan gap.
- **Type consistency:** `SenseiState`/`SenseiEvent`/`ServerMessage` are defined once and reused. `phoneme_frames` payload shape is identical across backend (Task 2.2) and mobile (Tasks 4.1, 4.4).
- **Known trade-off:** The plan uses push-to-talk + per-turn m4a blobs instead of streaming PCM via VAD. This makes Milestone 4 demo-able without Silero on-device, at the cost of higher per-turn latency. Silero streaming is a follow-up, not in scope here.
