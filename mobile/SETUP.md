# JLPT Sensei Mobile — Setup Guide

A step-by-step guide to run the voice agent on your phone.

---

## 0. What you'll install (all free)

| Tool | Why | Where |
|---|---|---|
| Node.js 18+ | Runs Expo / Metro | https://nodejs.org |
| Python 3.10+ | FastAPI backend | https://python.org |
| Docker Desktop | VOICEVOX + Postgres | https://docker.com |
| Ollama | Local LLM (qwen2.5) | https://ollama.com |
| FFmpeg | Decode phone audio server-side | `winget install ffmpeg` (Windows) |
| Expo Go app | On your phone, to run the app | App Store / Play Store |

---

## 1. Backend one-time setup

```bash
# From repo root
docker compose up -d postgres voicevox

# Verify VOICEVOX is up (should return JSON):
curl http://localhost:50021/version

# Install backend Python deps
cd backend
pip install -r requirements.txt

# Apply the new DB migration (only needed once)
docker compose exec postgres psql -U jpuser -d japanese_learning \
    -f /docker-entrypoint-initdb.d/002_conversation_turns.sql

# If you use Supabase Cloud instead of local Postgres: paste
# database/migrations/002_conversation_turns.sql into the Supabase SQL editor.
```

---

## 2. Pull the LLM models (one-time, ~10GB download)

Check your free RAM first:
- **≥16 GB** → use `qwen2.5:14b-instruct` (best quality).
- **8–16 GB** → use `qwen2.5:7b-instruct` (edit `backend/app/ai/conversation.py` — change `OLLAMA_MODEL = "qwen2.5:7b"`).
- **<8 GB** → use `qwen2.5:3b` for everything.

```bash
ollama pull qwen2.5:14b-instruct  # or 7b-instruct
ollama pull qwen2.5:3b            # small model used by the intent router
```

Ollama runs as a local service on `http://localhost:11434` — nothing else to start.

---

## 3. Run the backend

```bash
cd backend
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**First request downloads kotoba-whisper (~1.5 GB)**. This takes a few minutes the first time and is cached afterwards.

Verify: open `http://localhost:8000/docs` — you should see `/ws/voice-agent` in the API docs.

---

## 4. Find your PC's LAN IP

Your phone needs to reach the backend. On Windows:

```powershell
ipconfig | findstr IPv4
```

Look for something like `192.168.1.42`. Remember that number.

Make sure your phone and PC are on the **same Wi-Fi network**.

---

## 5. Mobile app setup

```bash
cd mobile
cp .env.local.example .env.local
```

Edit `.env.local`:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
EXPO_PUBLIC_BACKEND_HTTP_URL=http://192.168.1.42:8000
EXPO_PUBLIC_BACKEND_WS_URL=ws://192.168.1.42:8000/ws/voice-agent
```

Get Supabase credentials from **Supabase Dashboard → Settings → API**. If you haven't created a Supabase project yet, follow `SUPABASE_SETUP.md` in the repo root.

```bash
npm install
npx expo start --tunnel
```

Scan the QR with **Expo Go** on your phone. The app will launch.

> `--tunnel` routes through Expo's servers so it works even on weird networks. Remove it if you want direct LAN (faster).

---

## 6. First-launch flow

1. Register (email + 6-char password).
2. Pick JLPT level (N5 recommended if you're new).
3. Pick sensei: **Kawaii** (😊, cheerful), **Strict** (🧐, corrects every mistake), or **Shiba** (🐕, short playful).
4. Land on the 先生 tab. You see the animated sensei and a mic button.
5. **Hold** the mic, say 「こんにちは、先生」, release.
6. Within ~3–8 seconds: your Japanese appears, sensei's Japanese reply appears with reading + Tanglish, sensei plays audio with lip-sync.

Expected sensei state transitions: 😊 → 👂 → 🤔 → 🗣️ → 😊.

---

## 7. JLPT mock test

Tap the **JLPT** tab. A question loads from your backend (falls back to local samples if `/jlpt/practice` isn't available). Sensei celebrates 🎉 on correct, looks 🥲 on wrong.

---

## 8. Troubleshooting

| Symptom | Fix |
|---|---|
| "Couldn't load sessions" on history tab | Check `EXPO_PUBLIC_SUPABASE_URL` / anon key in `.env.local`. |
| WebSocket disconnects immediately | The backend needs a non-empty `?token=` query param. Make sure you're logged in — the mobile app uses your Supabase session JWT automatically. |
| "Disconnected" never goes away | Confirm phone + PC on same Wi-Fi. Curl `http://<PC-IP>:8000/health` from phone browser. Windows firewall often blocks port 8000 — open it or use `--tunnel`. |
| No audio plays | VOICEVOX container must be running (`docker ps` should show `jp_voicevox`). Test: `curl http://localhost:50021/version`. |
| ASR returns empty / errors | kotoba-whisper download may have failed. Check backend console logs. Ensure `ffmpeg` is on PATH (`ffmpeg -version`). |
| LLM responses are garbled / fallback | Ollama not running, or model not pulled. `ollama list` must show qwen2.5. |
| Out of memory | Drop to `qwen2.5:7b-instruct`. Close other apps. |

---

## 9. Sharing with a friend (free)

If your PC stays on, install [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) and run:

```bash
cloudflared tunnel --url http://localhost:8000
```

Copy the generated `https://...trycloudflare.com` URL, paste into **Settings → Backend HTTP/WS** on your friend's device (swap `https://` for `wss://` in the WebSocket URL). Cost: $0.

---

## Testing

```bash
# Backend
cd backend && pytest

# Mobile (pure functions only)
cd mobile && npm test
```

Integration smoke test (end-to-end): `curl -i http://localhost:50021/version && curl -i http://localhost:8000/health && curl -i http://localhost:11434/api/tags` — all three must return 200.
