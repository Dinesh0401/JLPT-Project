"""Pronunciation Practice API — score user audio against target word."""

from typing import Optional
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timezone

from app.database.session import get_db
from app.models import User, LearningProgress
from app.schemas import PronunciationResult
from app.services.dependencies import get_current_user_optional
from app.ai.speech_recognition import transcribe_for_pronunciation
from app.ai.tts_pronunciation import compute_pronunciation_score, synthesize_japanese_tts

router = APIRouter()


@router.post("/check", response_model=PronunciationResult)
async def check_pronunciation(
    target_word: str = Form(..., description="The Japanese word to pronounce"),
    audio: UploadFile = File(..., description="User's recorded audio (webm/wav/mp3)"),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Pronunciation scoring pipeline:
    1. Transcribe user audio with Whisper (pronunciation-tuned)
    2. Compare against target word using Levenshtein similarity
    3. Return score, phoneme-level feedback, suggestions
    """
    audio_bytes = await audio.read()
    if len(audio_bytes) < 100:
        raise HTTPException(status_code=400, detail="Audio file is too short or empty")

    # Step 1: Transcribe with target-word hint
    transcript = await transcribe_for_pronunciation(audio_bytes, target_word)
    user_text = transcript.get("text", "").strip()

    # Step 2: Score
    score_result = compute_pronunciation_score(target_word, user_text)

    # Step 3: Update progress (only if authenticated)
    if current_user:
        progress = db.query(LearningProgress).filter(
            LearningProgress.user_id == current_user.id
        ).first()
        if progress:
            progress.pronunciation_attempts = (progress.pronunciation_attempts or 0) + 1
            progress.last_activity = datetime.now(timezone.utc)
            db.commit()

    return PronunciationResult(
        score=score_result["score"],
        feedback=score_result["feedback"],
        phoneme_scores=score_result["phoneme_scores"],
        user_transcript=user_text or None,
        target_word=target_word,
        suggestions=score_result["suggestions"],
    )


@router.get("/native-audio")
async def get_native_audio(
    word: str,
    slow: bool = False,
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """Generate TTS audio for a target word (native pronunciation reference)."""
    audio_url = await synthesize_japanese_tts(word, slow=slow)
    if not audio_url:
        raise HTTPException(status_code=500, detail="TTS generation failed")
    return {"audio_url": audio_url, "word": word}
