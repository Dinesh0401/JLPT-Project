"""JLPT Exam API — questions, submission, results."""

import random
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from datetime import datetime

from app.database.session import get_db
from app.models import JLPTQuestion, ExamResult as ExamResultModel, LearningProgress, User, JLPTLevel, QuestionType
from app.schemas import JLPTQuestionOut, ExamSubmission, ExamResult
from app.services.dependencies import get_current_user
from app.ai.exam_generator import generate_ai_question

router = APIRouter()


@router.get("/questions", response_model=list[JLPTQuestionOut])
def get_questions(
    level: str = Query(..., description="JLPT level: N5, N4, N3, N2"),
    type: Optional[str] = Query(None, description="Question type: vocabulary, grammar, listening, reading"),
    count: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Fetch randomized JLPT questions for exam practice."""
    query = db.query(JLPTQuestion).filter(JLPTQuestion.level == level)
    if type:
        query = query.filter(JLPTQuestion.type == type)

    all_qs = query.all()
    if not all_qs:
        raise HTTPException(status_code=404, detail=f"No questions found for level {level}")

    selected = random.sample(all_qs, min(count, len(all_qs)))
    return [JLPTQuestionOut.model_validate(q) for q in selected]


@router.get("/generate-ai-question", response_model=JLPTQuestionOut)
async def generate_ai_jlpt_question(
    level: JLPTLevel = Query(JLPTLevel.N5),
    type: QuestionType = Query(QuestionType.vocabulary),
    topic: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Uses AI to generate a new JLPT-style question on the fly."""
    try:
        q_data = await generate_ai_question(level, type, topic)
        
        # We don't necessarily save it to DB every time to avoid junk, 
        # but we could. For now return as virtual question.
        # Ensure it fits schema
        return JLPTQuestionOut(
            id=random.randint(900000, 999999), # Virtual ID
            question=q_data["question"],
            question_reading=q_data.get("question_reading"),
            option_a=q_data["option_a"],
            option_b=q_data["option_b"],
            option_c=q_data["option_c"],
            option_d=q_data["option_d"],
            correct_answer=q_data["correct_answer"],
            explanation=q_data.get("explanation", ""),
            level=level,
            type=type,
            created_at=datetime.utcnow()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/submit", response_model=ExamResult)
def submit_exam(
    payload: ExamSubmission,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit exam answers, get score, save result to DB."""
    answers_detail = []
    correct_count = 0

    for answer in payload.answers:
        q_id = answer.get("question_id")
        selected = answer.get("selected_answer", "").upper()

        question = db.query(JLPTQuestion).filter(JLPTQuestion.id == q_id).first()
        if not question:
            continue

        is_correct = selected == question.correct_answer.upper()
        if is_correct:
            correct_count += 1

        answers_detail.append({
            "question_id": q_id,
            "question": question.question,
            "selected": selected,
            "correct": question.correct_answer.upper(),
            "is_correct": is_correct,
            "explanation": question.explanation,
        })

    total = len(answers_detail)
    score = round((correct_count / total) * 100, 1) if total > 0 else 0.0

    # Persist to DB
    result = ExamResultModel(
        user_id=current_user.id,
        level=payload.level,
        score=score,
        total_questions=total,
        correct_answers=correct_count,
        answers_detail=answers_detail,
        time_taken_seconds=payload.time_taken_seconds,
        completed_at=datetime.utcnow(),
    )
    db.add(result)

    # Update learning progress scores list
    progress = db.query(LearningProgress).filter(
        LearningProgress.user_id == current_user.id
    ).first()
    if progress:
        scores = progress.practice_scores or []
        scores.append({
            "level": payload.level,
            "score": score,
            "date": datetime.utcnow().isoformat(),
        })
        progress.practice_scores = scores
        progress.last_activity = datetime.utcnow()

    db.commit()

    return ExamResult(
        score=score,
        total_questions=total,
        correct_answers=correct_count,
        answers_detail=answers_detail,
        level=payload.level,
        time_taken_seconds=payload.time_taken_seconds,
    )


@router.get("/history")
def exam_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get the current user's exam history."""
    results = (
        db.query(ExamResultModel)
        .filter(ExamResultModel.user_id == current_user.id)
        .order_by(ExamResultModel.completed_at.desc())
        .limit(20)
        .all()
    )
    return [
        {
            "id": r.id,
            "level": r.level,
            "score": r.score,
            "total_questions": r.total_questions,
            "correct_answers": r.correct_answers,
            "time_taken_seconds": r.time_taken_seconds,
            "completed_at": r.completed_at.isoformat(),
        }
        for r in results
    ]
