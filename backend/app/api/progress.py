"""User Learning Progress API."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models import User, LearningProgress
from app.schemas import ProgressOut
from app.services.dependencies import get_current_user

router = APIRouter()


@router.get("/user", response_model=ProgressOut)
def get_user_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get the current user's learning progress summary."""
    progress = db.query(LearningProgress).filter(
        LearningProgress.user_id == current_user.id
    ).first()

    if not progress:
        raise HTTPException(status_code=404, detail="Progress record not found")

    return ProgressOut(
        user_id=current_user.id,
        vocab_completed_count=len(progress.vocab_completed or []),
        grammar_completed_count=len(progress.grammar_completed or []),
        practice_scores=progress.practice_scores or [],
        conversation_count=progress.conversation_count or 0,
        pronunciation_attempts=progress.pronunciation_attempts or 0,
        streak_days=progress.streak_days or 0,
        last_activity=progress.last_activity,
    )


@router.post("/vocab/{vocab_id}/complete")
def mark_vocab_complete(
    vocab_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a vocabulary item as completed."""
    progress = db.query(LearningProgress).filter(
        LearningProgress.user_id == current_user.id
    ).first()
    if not progress:
        raise HTTPException(status_code=404, detail="Progress not found")

    completed = list(progress.vocab_completed or [])
    if vocab_id not in completed:
        completed.append(vocab_id)
        progress.vocab_completed = completed
        db.commit()

    return {"vocab_id": vocab_id, "completed": True}


@router.post("/grammar/{rule_id}/complete")
def mark_grammar_complete(
    rule_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a grammar rule as completed."""
    progress = db.query(LearningProgress).filter(
        LearningProgress.user_id == current_user.id
    ).first()
    if not progress:
        raise HTTPException(status_code=404, detail="Progress not found")

    completed = list(progress.grammar_completed or [])
    if rule_id not in completed:
        completed.append(rule_id)
        progress.grammar_completed = completed
        db.commit()

    return {"rule_id": rule_id, "completed": True}
