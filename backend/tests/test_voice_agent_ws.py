import json
import time

import pytest
from fastapi.testclient import TestClient
from jose import jwt
from unittest.mock import patch, AsyncMock

from app.api.voice_agent import AuthError, _verify_token
from app.config import get_settings
from app.main import app


def test_voice_agent_ws_rejects_missing_token():
    client = TestClient(app)
    with pytest.raises(Exception):
        with client.websocket_connect("/ws/voice-agent"):
            pass


@pytest.mark.asyncio
async def test_verify_token_dev_mode_accepts_any_string(monkeypatch):
    monkeypatch.setattr(get_settings(), "supabase_jwt_secret", "", raising=False)
    claims = await _verify_token("anything-non-empty")
    assert claims["auth_mode"] == "dev_unverified"


@pytest.mark.asyncio
async def test_verify_token_dev_mode_rejects_empty():
    with pytest.raises(AuthError):
        await _verify_token("")


@pytest.mark.asyncio
async def test_verify_token_strict_accepts_valid_jwt(monkeypatch):
    secret = "test-secret-please-change"
    monkeypatch.setattr(get_settings(), "supabase_jwt_secret", secret, raising=False)
    monkeypatch.setattr(get_settings(), "supabase_jwt_audience", "authenticated", raising=False)
    token = jwt.encode(
        {"sub": "user-123", "aud": "authenticated", "exp": int(time.time()) + 60},
        secret,
        algorithm="HS256",
    )
    claims = await _verify_token(token)
    assert claims["sub"] == "user-123"


@pytest.mark.asyncio
async def test_verify_token_strict_rejects_bad_signature(monkeypatch):
    monkeypatch.setattr(get_settings(), "supabase_jwt_secret", "real-secret", raising=False)
    monkeypatch.setattr(get_settings(), "supabase_jwt_audience", "authenticated", raising=False)
    token = jwt.encode(
        {"sub": "user-123", "aud": "authenticated", "exp": int(time.time()) + 60},
        "wrong-secret",
        algorithm="HS256",
    )
    with pytest.raises(AuthError):
        await _verify_token(token)


def test_voice_agent_ws_config_and_end_turn():
    with patch("app.api.voice_agent._verify_token", new=AsyncMock(return_value={"sub": "u1"})), \
         patch("app.api.voice_agent.StreamingASR.start", new=AsyncMock(return_value=None)), \
         patch("app.api.voice_agent._process_turn", new=AsyncMock(return_value={
             "jp": "はい", "reading": "はい", "tanglish": "yes da", "correction": None,
         })), \
         patch("app.api.voice_agent._tts", new=AsyncMock(return_value={"audio": b"", "phonemes": []})), \
         patch("app.api.voice_agent.classify_intent", new=AsyncMock(return_value={
             "intent": "conversation", "confidence": 0.9,
         })):
        client = TestClient(app)
        with client.websocket_connect("/ws/voice-agent?token=fake") as ws:
            ws.send_text(json.dumps({
                "type": "config",
                "jlpt_level": "N4",
                "character": "kawaii",
                "voice_id": 2,
            }))
            ws.send_text(json.dumps({"type": "end_turn", "text": "こんにちは"}))
            types_seen = set()
            for _ in range(5):
                raw = ws.receive_text()
                types_seen.add(json.loads(raw)["type"])
                if "turn_done" in types_seen:
                    break
            assert "asr_final" in types_seen
            assert "llm_final" in types_seen
            assert "turn_done" in types_seen
