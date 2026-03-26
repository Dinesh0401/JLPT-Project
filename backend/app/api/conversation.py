"""Conversation API — text/keyword/speech conversation endpoints."""

from typing import Optional, List
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timezone

from app.database.session import get_db
from app.models import User, LearningProgress, ConversationSession
from app.schemas import (
    SpeechConversationRequest, ConversationResponse, KeywordConversationRequest
)
from app.services.dependencies import get_current_user_optional
from app.ai.conversation import generate_conversation_reply, generate_keyword_dialogue
from app.ai.speech_recognition import transcribe_audio
from app.ai.tts_pronunciation import synthesize_japanese_tts

router = APIRouter()


def _normalize_vocab_highlights(highlights) -> List[dict]:
    """Normalize vocab_highlights to ensure correct format."""
    if not highlights:
        return []
    result = []
    for item in highlights:
        if isinstance(item, dict):
            result.append(item)
        elif isinstance(item, str):
            result.append({"word": item, "reading": "", "meaning": ""})
    return result


@router.post("/text", response_model=ConversationResponse)
async def text_conversation(
    payload: SpeechConversationRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Text-based conversation with the AI tutor.
    Accepts plain text or Japanese input and returns a structured response.
    """
    if not payload.text:
        raise HTTPException(status_code=400, detail="Text input is required")

    history = [m.model_dump() for m in (payload.history or [])]
    result = await generate_conversation_reply(
        user_input=payload.text,
        level=payload.level,
        topic=payload.topic,
        history=history,
    )

    # Generate TTS audio for the Japanese reply
    audio_url = await synthesize_japanese_tts(result.get("jp", ""))

    # Update conversation count in progress (only if authenticated)
    if current_user:
        _update_conversation_progress(db, current_user.id)
        _save_conversation_message(db, current_user.id, payload.text, result, payload.level, payload.topic)

    return ConversationResponse(
        jp=result.get("jp", ""),
        en=result.get("en", ""),
        tanglish=result.get("tanglish", ""),
        audio_url=audio_url,
        vocab_highlights=_normalize_vocab_highlights(result.get("vocab_highlights", [])),
        grammar_notes=result.get("grammar_notes", []),
    )


@router.post("/keyword", response_model=ConversationResponse)
async def keyword_conversation(
    payload: KeywordConversationRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Generate a Japanese dialogue from keywords.
    Example: keywords='restaurant order food' → full scenario dialogue.
    """
    result = await generate_keyword_dialogue(
        keywords=payload.keywords,
        level=payload.level,
        topic=payload.topic,
    )

    audio_url = await synthesize_japanese_tts(result.get("jp", ""))
    if current_user:
        _update_conversation_progress(db, current_user.id)

    return ConversationResponse(
        jp=result.get("jp", ""),
        en=result.get("en", ""),
        tanglish=result.get("tanglish", ""),
        audio_url=audio_url,
        vocab_highlights=_normalize_vocab_highlights(result.get("vocab_highlights", [])),
        grammar_notes=result.get("grammar_notes", []),
    )


@router.post("/speech", response_model=ConversationResponse)
async def speech_conversation(
    level: str = Form(default="N4"),
    topic: Optional[str] = Form(default=None),
    audio: UploadFile = File(..., description="Audio file (webm, wav, mp3)"),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Full speech-to-speech pipeline:
    1. Transcribe user audio via Whisper
    2. Send transcript to LLM
    3. Generate TTS audio for reply
    """
    audio_bytes = await audio.read()
    if len(audio_bytes) < 100:
        raise HTTPException(status_code=400, detail="Audio file is too short or empty")

    # Step 1: Transcribe
    transcript = await transcribe_audio(audio_bytes, filename=audio.filename or "audio.webm")
    user_text = transcript.get("text", "").strip()

    if not user_text:
        raise HTTPException(
            status_code=422,
            detail="Could not transcribe audio. Please speak clearly and try again.",
        )

    # Step 2: Generate AI response
    result = await generate_conversation_reply(
        user_input=user_text,
        level=level,
        topic=topic,
    )

    # Step 3: TTS
    audio_url = await synthesize_japanese_tts(result.get("jp", ""))
    if current_user:
        _update_conversation_progress(db, current_user.id)

    return ConversationResponse(
        jp=result.get("jp", ""),
        en=result.get("en", ""),
        tanglish=result.get("tanglish", ""),
        audio_url=audio_url,
        vocab_highlights=_normalize_vocab_highlights(result.get("vocab_highlights", [])),
        grammar_notes=result.get("grammar_notes", []),
    )


# ─────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────

def _update_conversation_progress(db: Session, user_id: int):
    progress = db.query(LearningProgress).filter(
        LearningProgress.user_id == user_id
    ).first()
    if progress:
        progress.conversation_count = (progress.conversation_count or 0) + 1
        progress.last_activity = datetime.now(timezone.utc)
        db.commit()


def _save_conversation_message(
    db: Session,
    user_id: int,
    user_text: str,
    ai_result: dict,
    level: str,
    topic: Optional[str],
):
    now = datetime.now(timezone.utc)
    session = ConversationSession(
        user_id=user_id,
        topic=topic,
        level=level,
        messages=[
            {"role": "user", "content": user_text, "timestamp": now.isoformat()},
            {
                "role": "assistant",
                "jp": ai_result.get("jp"),
                "en": ai_result.get("en"),
                "tanglish": ai_result.get("tanglish"),
                "timestamp": now.isoformat(),
            },
        ],
    )
    db.add(session)
    db.commit()
