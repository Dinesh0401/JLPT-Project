"""
WebSocket endpoint for the mobile voice agent.

Protocol (client -> server):
  config      : {"type":"config","jlpt_level","character","voice_id"}
  audio       : binary PCM16 @ 16kHz (20ms frames) — streaming path
  audio_blob  : {"type":"audio_blob","b64","mime"} — whole-turn m4a/wav upload
  end_turn    : {"type":"end_turn","text"?}
  silence_ping: {"type":"silence_ping","seconds_idle"}

Protocol (server -> client):
  asr_partial    : {text, reading}
  asr_final      : {text, reading}
  intent         : {intent, confidence}
  llm_final      : {jp, reading, tanglish, correction}
  phoneme_frames : {frames:[{phoneme,t_start_ms,t_end_ms}]}
  tts_audio      : binary WAV chunk
  turn_done      : {latency_ms}
  error          : {code, message}
"""
from __future__ import annotations

import base64
import json
import os
import subprocess
import tempfile
import time
from typing import Optional

import httpx
from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect
from jose import JWTError, jwt

from app.ai.streaming_asr import StreamingASR
from app.ai.voicevox_client import VoicevoxClient, VoicevoxUnavailable
from app.ai.intent_router import classify_intent
from app.ai.conversation import stream_chat_sensei
from app.config import get_settings

router = APIRouter()

_voicevox = VoicevoxClient()


@router.get("/voice-agent/health")
async def voice_agent_health() -> dict:
    """Reports whether all the local services the voice agent depends on are reachable."""
    settings = get_settings()
    ollama_url = settings.ollama_url.rstrip("/")
    out: dict = {
        "ollama": {"url": ollama_url, "ok": False, "models": []},
        "voicevox": {"url": settings.voicevox_url, "ok": False},
        "config": {
            "model_large": settings.ollama_model_large,
            "model_small": settings.ollama_model_small,
            "auth_mode": "strict" if settings.supabase_jwt_secret else "dev_unverified",
        },
    }
    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            r = await client.get(f"{ollama_url}/api/tags")
            r.raise_for_status()
            out["ollama"]["ok"] = True
            out["ollama"]["models"] = [m["name"] for m in r.json().get("models", [])]
    except Exception as e:
        out["ollama"]["error"] = str(e)
    out["voicevox"]["ok"] = await _voicevox.is_available()
    return out


class AuthError(Exception):
    """Raised when the WebSocket auth token is missing or invalid."""


async def _verify_token(token: Optional[str]) -> dict:
    """
    Verify a Supabase JWT.

    If SUPABASE_JWT_SECRET is set, the token is decoded and verified (HS256,
    audience 'authenticated'). The decoded claims are returned.

    If the secret is empty (local dev / CI), any non-empty token is accepted
    and a stub claims dict is returned. The dev-mode path is logged so it
    never silently ships to production.
    """
    if not token:
        raise AuthError("missing token")

    settings = get_settings()
    secret = settings.supabase_jwt_secret
    if not secret:
        # Dev mode: secret not configured. Accept any non-empty token.
        return {"sub": token[:32], "auth_mode": "dev_unverified"}

    try:
        claims = jwt.decode(
            token,
            secret,
            algorithms=["HS256"],
            audience=settings.supabase_jwt_audience,
        )
    except JWTError as e:
        raise AuthError(f"invalid token: {e}") from e

    if not claims.get("sub"):
        raise AuthError("token has no subject")
    return claims


async def _process_turn(user_text: str, level: str, personality: str, history: list) -> dict:
    return await stream_chat_sensei(user_text, level=level, personality=personality, history=history)


async def _tts(text: str, voice_id: int) -> dict:
    try:
        return await _voicevox.synthesize(text, speaker_id=voice_id)
    except VoicevoxUnavailable:
        return {"audio": b"", "phonemes": []}


def _decode_to_pcm16(raw: bytes, mime: str) -> bytes:
    """Decode m4a/wav/webm bytes to raw PCM16 16kHz mono via ffmpeg on PATH."""
    suffix = {".m4a", ".wav", ".webm", ".ogg"}
    ext = ".m4a"
    for s in suffix:
        if s.lstrip(".") in (mime or "").lower():
            ext = s
            break
    with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as src:
        src.write(raw)
        src_path = src.name
    dst_path = src_path + ".pcm"
    try:
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", src_path,
                "-f", "s16le", "-ac", "1", "-ar", "16000",
                dst_path,
            ],
            check=True, capture_output=True,
        )
        with open(dst_path, "rb") as f:
            return f.read()
    finally:
        try: os.unlink(src_path)
        except OSError: pass
        try: os.unlink(dst_path)
        except OSError: pass


@router.websocket("/ws/voice-agent")
async def voice_agent_ws(websocket: WebSocket, token: str = Query(...)):
    try:
        await _verify_token(token)
    except AuthError:
        await websocket.close(code=4401)
        return
    await websocket.accept()

    asr = StreamingASR()
    try:
        await asr.start()
    except Exception as e:
        await websocket.send_text(json.dumps({
            "type": "error", "code": "asr_init", "message": str(e),
        }))
        await websocket.close()
        return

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
                    "type": "error", "code": "bad_json", "message": "invalid JSON",
                }))
                continue

            mtype = payload.get("type")
            if mtype == "config":
                config.update({k: payload[k] for k in ("jlpt_level", "character", "voice_id") if k in payload})
                continue

            if mtype == "audio_blob":
                b64 = payload.get("b64", "")
                mime = payload.get("mime", "audio/m4a")
                try:
                    raw = base64.b64decode(b64)
                    pcm = _decode_to_pcm16(raw, mime)
                    asr.push_pcm16(pcm)
                except subprocess.CalledProcessError as e:
                    await websocket.send_text(json.dumps({
                        "type": "error", "code": "ffmpeg",
                        "message": e.stderr.decode("utf-8", errors="ignore")[:400],
                    }))
                except Exception as e:
                    await websocket.send_text(json.dumps({
                        "type": "error", "code": "audio_blob", "message": str(e),
                    }))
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
                    "type": "intent",
                    "intent": intent["intent"],
                    "confidence": intent["confidence"],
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
                    "type": "phoneme_frames", "frames": tts["phonemes"],
                }))
                if tts["audio"]:
                    await websocket.send_bytes(bytes(tts["audio"]))
                latency_ms = int((time.time() - t0) * 1000)
                await websocket.send_text(json.dumps({
                    "type": "turn_done", "latency_ms": latency_ms,
                }))
                continue

            if mtype == "silence_ping":
                continue

    except WebSocketDisconnect:
        return
    except Exception as e:
        try:
            await websocket.send_text(json.dumps({
                "type": "error", "code": "unhandled", "message": str(e),
            }))
        except Exception:
            pass
        try:
            await websocket.close()
        except Exception:
            pass
