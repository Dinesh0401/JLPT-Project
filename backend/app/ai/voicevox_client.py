"""
VOICEVOX Engine HTTP client.

Two-step synthesis:
  POST /audio_query?text=...&speaker=... -> accent_phrases + timing
  POST /synthesis?speaker=... (body: audio_query) -> WAV bytes

We extract per-mora phoneme timing from accent_phrases.mora_list so the
mobile app can lip-sync the Rive sensei.
"""
from __future__ import annotations

from typing import Any, Dict, List

import httpx

_TIMEOUT = 30.0


class VoicevoxUnavailable(RuntimeError):
    pass


class VoicevoxClient:
    def __init__(self, base_url: str | None = None):
        if base_url is None:
            from app.config import get_settings
            base_url = get_settings().voicevox_url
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
    """Walk accent_phrases -> moras, accumulate start/end in ms."""
    out: List[Dict[str, Any]] = []
    t_ms = float(audio_query.get("prePhonemeLength", 0.0)) * 1000.0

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
