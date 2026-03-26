"""TTS using gTTS and pronunciation scoring."""
import os
import uuid
from typing import Optional
from app.config import get_settings
settings = get_settings()
AUDIO_DIR = "audio_storage"


async def synthesize_japanese_tts(text: str, slow: bool = False) -> Optional[str]:
    if not text or not text.strip():
        print("TTS error: No text to speak")
        return None
    try:
        from gtts import gTTS
        os.makedirs(AUDIO_DIR, exist_ok=True)
        filename = f"{uuid.uuid4().hex}.mp3"
        filepath = os.path.join(AUDIO_DIR, filename)
        gTTS(text=text, lang="ja", slow=slow).save(filepath)
        return f"/audio/{filename}"
    except Exception as e:
        print(f"TTS error: {e}")
        return None


def compute_pronunciation_score(target: str, user_transcript: str) -> dict:
    if not user_transcript:
        return {"score": 0.0, "feedback": "No speech detected", "phoneme_scores": [], "suggestions": "Please speak clearly."}
    similarity = _levenshtein_similarity(target.strip(), user_transcript.strip())
    score = round(similarity * 100, 1)
    target_phonemes = list(target.strip())
    user_phonemes = list(user_transcript.strip())
    phoneme_scores = []
    for i, ph in enumerate(target_phonemes[:8]):
        match = i < len(user_phonemes) and user_phonemes[i] == ph
        status = "good" if match else ("ok" if i < len(user_phonemes) else "bad")
        phoneme_scores.append({"phoneme": ph, "score": 1.0 if match else 0.3, "status": status})
    if score >= 85:
        feedback, suggestions = "Excellent! 🎉", "Perfect! Keep it up."
    elif score >= 65:
        feedback, suggestions = "Good — Keep Practicing!", "Focus on vowel lengths and pitch."
    elif score >= 40:
        feedback, suggestions = "Needs Improvement", "Listen to native audio and mimic the rhythm."
    else:
        feedback, suggestions = "Keep Trying!", "Go slowly — one mora at a time."
    return {"score": score, "feedback": feedback, "phoneme_scores": phoneme_scores, "suggestions": suggestions}


def _levenshtein_similarity(s1: str, s2: str) -> float:
    if not s1 and not s2: return 1.0
    if not s1 or not s2: return 0.0
    m, n = len(s1), len(s2)
    dp = [[0]*(n+1) for _ in range(m+1)]
    for i in range(m+1): dp[i][0] = i
    for j in range(n+1): dp[0][j] = j
    for i in range(1, m+1):
        for j in range(1, n+1):
            dp[i][j] = dp[i-1][j-1] if s1[i-1]==s2[j-1] else 1+min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1])
    return 1.0 - dp[m][n] / max(m, n)
