"""
Speech Recognition — uses OpenAI Whisper API if key is set,
otherwise returns empty transcript (speech features disabled in local mode).
"""
import os, tempfile
from app.config import get_settings
settings = get_settings()


async def transcribe_audio(audio_bytes: bytes, filename: str = "audio.webm") -> dict:
    if not settings.openai_api_key:
        return {"text": "", "language": "ja", "error": "No OpenAI key — speech disabled in local mode"}
    try:
        from openai import OpenAI
        client = OpenAI(api_key=settings.openai_api_key)
        suffix = os.path.splitext(filename)[-1] or ".webm"
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
            tmp.write(audio_bytes); tmp_path = tmp.name
        try:
            with open(tmp_path, "rb") as f:
                response = client.audio.transcriptions.create(model="whisper-1", file=f, language="ja")
            return {"text": response.text, "language": "ja"}
        finally:
            os.unlink(tmp_path)
    except Exception as e:
        return {"text": "", "language": "ja", "error": str(e)}


async def transcribe_for_pronunciation(audio_bytes: bytes, target_word: str) -> dict:
    if not settings.openai_api_key:
        return {"text": target_word, "language": "ja"}
    return await transcribe_audio(audio_bytes)
