"""Additive LMS-style API endpoints built on top of the existing platform."""

from __future__ import annotations

from datetime import datetime
from typing import Optional
import random

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.lms_content import (
    GRAMMAR_LESSONS,
    HIRAGANA_ITEMS,
    KANJI_ITEMS,
    KATAKANA_ITEMS,
    LEARNING_PATH_MODULES,
    VISUAL_MEMORY_ITEMS,
)
from app.models import (
    CourseMaterial,
    ExamPaper,
    JLPTLevel,
    JLPTQuestion,
    LearningProgress,
    PracticeAnswer,
    PracticeAttempt,
    ProgressStatus,
    QuestionType,
    StudentProgress,
    Teacher,
    User,
    Vocabulary,
)
from app.schemas import (
    AdminOverviewResponse,
    CharacterModuleResponse,
    DashboardSummaryResponse,
    ExamPaperAttemptRequest,
    ExamPaperResponse,
    GrammarLessonResponse,
    LearningPathModuleOut,
    LearningPathOverviewResponse,
    PracticeTestGenerateRequest,
    PracticeTestOut,
    PracticeTestSubmitRequest,
    StudentProgressOut,
    StudentProgressUpdate,
    VisualMemoryResponse,
)
from app.services.dependencies import get_current_user

router = APIRouter(prefix="/lms", tags=["LMS"])


def _get_or_create_learning_progress(db: Session, user_id: int) -> LearningProgress:
    progress = db.query(LearningProgress).filter(LearningProgress.user_id == user_id).first()
    if progress:
        return progress
    progress = LearningProgress(user_id=user_id)
    db.add(progress)
    db.commit()
    db.refresh(progress)
    return progress


def _ensure_student_progress_rows(db: Session, user_id: int) -> list[StudentProgress]:
    rows = db.query(StudentProgress).filter(StudentProgress.user_id == user_id).all()
    if rows:
        return rows

    created = []
    for idx, module in enumerate(LEARNING_PATH_MODULES, start=1):
        created.append(
            StudentProgress(
                user_id=user_id,
                module_name=module["name"],
                lesson_id=module["lesson_ids"][0] if module["lesson_ids"] else f"lesson-{idx}",
                status=ProgressStatus.not_started,
                score=0.0,
            )
        )
    db.add_all(created)
    db.commit()
    return db.query(StudentProgress).filter(StudentProgress.user_id == user_id).all()


def _module_slug(module_name: str) -> str:
    return module_name.lower().replace(" ", "-")


@router.get("/learning-path", response_model=LearningPathOverviewResponse)
def get_learning_path(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = _ensure_student_progress_rows(db, current_user.id)
    completed = sum(1 for row in rows if row.status == ProgressStatus.completed)
    module_map = {row.module_name: row for row in rows}
    next_row = next((row for row in rows if row.status != ProgressStatus.completed), None)
    modules = [
        LearningPathModuleOut(
            slug=module["slug"],
            name=module["name"],
            description=module["description"],
            estimated_minutes=module["estimated_minutes"],
            status=(module_map[module["name"]].status.value if module["name"] in module_map else "not_started"),
            progress_percent=(100 if module_map[module["name"]].status == ProgressStatus.completed else 50 if module_map[module["name"]].status == ProgressStatus.in_progress else 0),
            score=module_map[module["name"]].score if module["name"] in module_map else 0.0,
        )
        for module in LEARNING_PATH_MODULES
    ]
    return LearningPathOverviewResponse(
        modules=modules,
        completed_modules=completed,
        progress_percent=round((completed / len(LEARNING_PATH_MODULES)) * 100, 1),
        next_lesson_slug=_module_slug(next_row.module_name) if next_row else None,
        next_lesson_title=next_row.module_name if next_row else None,
    )


@router.get("/student-progress", response_model=list[StudentProgressOut])
def get_student_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return _ensure_student_progress_rows(db, current_user.id)


@router.post("/student-progress", response_model=StudentProgressOut)
def upsert_student_progress(
    payload: StudentProgressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    row = db.query(StudentProgress).filter(
        StudentProgress.user_id == current_user.id,
        StudentProgress.module_name == payload.module_name,
    ).first()
    if not row:
        row = StudentProgress(user_id=current_user.id, module_name=payload.module_name, lesson_id=payload.lesson_id)
        db.add(row)

    row.lesson_id = payload.lesson_id
    row.status = ProgressStatus(payload.status)
    row.score = payload.score
    row.last_accessed = datetime.utcnow()
    db.commit()
    db.refresh(row)

    learning_progress = _get_or_create_learning_progress(db, current_user.id)
    learning_progress.points = max(0, learning_progress.points + (15 if row.status == ProgressStatus.completed else 5))
    learning_progress.badges = list(sorted(set((learning_progress.badges or []) + (["Module Master"] if row.status == ProgressStatus.completed else []))))
    learning_progress.last_activity = datetime.utcnow()
    db.commit()
    return row


@router.get("/modules/hiragana", response_model=CharacterModuleResponse)
def get_hiragana_module():
    return CharacterModuleResponse(title="Hiragana", subtitle="Learn the first Japanese script with audio and quizzes.", items=HIRAGANA_ITEMS, quiz_modes=["character recognition", "typing practice", "pronunciation playback"])


@router.get("/modules/katakana", response_model=CharacterModuleResponse)
def get_katakana_module():
    return CharacterModuleResponse(title="Katakana", subtitle="Learn katakana for loan words and names.", items=KATAKANA_ITEMS, quiz_modes=["identify character", "identify pronunciation", "typing practice"])


@router.get("/modules/kanji", response_model=CharacterModuleResponse)
def get_kanji_module():
    return CharacterModuleResponse(title="Kanji Introduction", subtitle="Starter N5 kanji cards with meanings and readings.", items=KANJI_ITEMS, quiz_modes=["meaning recall", "reading recall", "stroke review"])


@router.get("/modules/visual-memory", response_model=VisualMemoryResponse)
def get_visual_memory_module():
    return VisualMemoryResponse(items=VISUAL_MEMORY_ITEMS)


@router.get("/jlpt/n5/vocabulary", response_model=list[dict])
def get_n5_vocabulary(category: Optional[str] = Query(default=None), db: Session = Depends(get_db)):
    items = db.query(Vocabulary).filter(Vocabulary.level == JLPTLevel.N5).limit(50).all()
    results = [
        {
            "id": item.id,
            "word": item.word,
            "reading": item.reading,
            "meaning": item.meaning_en,
            "category": item.part_of_speech or "general",
            "example_sentence": item.example_sentence,
            "audio_url": item.audio_url,
            "review_due": "today",
        }
        for item in items
    ]
    return [item for item in results if not category or item["category"] == category]


@router.get("/jlpt/n5/grammar", response_model=list[GrammarLessonResponse])
def get_n5_grammar():
    return [GrammarLessonResponse(**lesson) for lesson in GRAMMAR_LESSONS]


@router.get("/exam-papers", response_model=list[ExamPaperResponse])
def get_exam_papers(year: Optional[int] = None, level: str = "N5", section: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(ExamPaper).filter(ExamPaper.jlpt_level == level.upper())
    if year is not None:
        query = query.filter(ExamPaper.year == year)
    if section:
        query = query.filter(ExamPaper.section == section)
    papers = query.order_by(ExamPaper.year.desc(), ExamPaper.id.asc()).all()
    return [ExamPaperResponse(id=paper.id, year=paper.year, jlpt_level=paper.jlpt_level, section=paper.section, question=paper.question, options=paper.options, correct_answer=paper.correct_answer, explanation=paper.explanation) for paper in papers]


@router.post("/exam-papers/attempt")
def submit_exam_paper_attempt(payload: ExamPaperAttemptRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    papers = db.query(ExamPaper).filter(ExamPaper.id.in_(payload.paper_ids)).all()
    paper_map = {paper.id: paper for paper in papers}
    answers_detail = []
    correct = 0
    for answer in payload.answers:
        paper = paper_map.get(answer["paper_id"])
        if not paper:
            continue
        is_correct = answer["selected_answer"] == paper.correct_answer
        correct += 1 if is_correct else 0
        answers_detail.append({"paper_id": paper.id, "question": paper.question, "selected": answer["selected_answer"], "correct": paper.correct_answer, "is_correct": is_correct, "explanation": paper.explanation})
    total = len(answers_detail) or 1
    score = round((correct / total) * 100, 1)
    progress = _get_or_create_learning_progress(db, current_user.id)
    progress.practice_scores = (progress.practice_scores or []) + [{"type": "previous-paper", "score": score, "date": datetime.utcnow().isoformat()}]
    db.commit()
    return {"score": score, "correct_answers": correct, "total_questions": total, "answers_detail": answers_detail}


@router.post("/practice-tests/generate", response_model=PracticeTestOut)
def generate_practice_test(payload: PracticeTestGenerateRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    query = db.query(JLPTQuestion).filter(JLPTQuestion.level == payload.jlpt_level.upper())
    if payload.section != "mixed":
        query = query.filter(JLPTQuestion.type == QuestionType(payload.section))
    questions = query.all()
    if not questions:
        raise HTTPException(status_code=404, detail="No questions available for this level and section.")
    selected = random.sample(questions, min(payload.number_of_questions, len(questions)))
    attempt = PracticeAttempt(user_id=current_user.id, jlpt_level=payload.jlpt_level.upper(), section=payload.section, question_count=len(selected))
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return PracticeTestOut(
        attempt_id=attempt.id,
        jlpt_level=attempt.jlpt_level,
        section=attempt.section,
        questions=[{"id": q.id, "question": q.question, "options": {"A": q.option_a, "B": q.option_b, "C": q.option_c, "D": q.option_d}, "type": q.type.value} for q in selected],
    )


@router.post("/practice-tests/{attempt_id}/submit")
def submit_practice_test(attempt_id: int, payload: PracticeTestSubmitRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    attempt = db.query(PracticeAttempt).filter(PracticeAttempt.id == attempt_id, PracticeAttempt.user_id == current_user.id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Practice attempt not found.")
    question_map = {question.id: question for question in db.query(JLPTQuestion).filter(JLPTQuestion.id.in_([item.question_id for item in payload.answers])).all()}
    correct = 0
    details = []
    for item in payload.answers:
        question = question_map.get(item.question_id)
        if not question:
            continue
        is_correct = item.selected_answer == question.correct_answer
        correct += 1 if is_correct else 0
        details.append(PracticeAnswer(attempt_id=attempt.id, question_id=question.id, question_text=question.question, selected_answer=item.selected_answer, correct_answer=question.correct_answer, is_correct=is_correct))
    db.add_all(details)
    total = len(details) or 1
    attempt.score = round((correct / total) * 100, 1)
    attempt.completed_at = datetime.utcnow()
    progress = _get_or_create_learning_progress(db, current_user.id)
    progress.practice_scores = (progress.practice_scores or []) + [{"type": "practice-test", "score": attempt.score, "date": datetime.utcnow().isoformat()}]
    progress.points += int(attempt.score)
    progress.accuracy_history = (progress.accuracy_history or []) + [{"date": datetime.utcnow().date().isoformat(), "score": attempt.score}]
    db.commit()
    return {"score": attempt.score, "correct_answers": correct, "total_questions": total}


@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    rows = _ensure_student_progress_rows(db, current_user.id)
    progress = _get_or_create_learning_progress(db, current_user.id)
    completed = [row.module_name for row in rows if row.status == ProgressStatus.completed]
    next_row = next((row for row in rows if row.status != ProgressStatus.completed), None)
    leaderboard = db.query(User.name, LearningProgress.points).join(LearningProgress, LearningProgress.user_id == User.id).order_by(LearningProgress.points.desc()).limit(5).all()
    return DashboardSummaryResponse(
        progress_percent=round((len(completed) / len(LEARNING_PATH_MODULES)) * 100, 1),
        completed_lessons=completed,
        vocabulary_mastery=progress.vocabulary_mastery,
        practice_scores=progress.practice_scores or [],
        recommended_next_lesson=next_row.module_name if next_row else None,
        weekly_study_minutes=progress.weekly_study_minutes,
        accuracy_history=progress.accuracy_history or [],
        points=progress.points,
        badges=progress.badges or [],
        streak_days=progress.streak_days,
        leaderboard=[{"name": row.name, "points": row.points} for row in leaderboard],
    )


@router.get("/admin/overview", response_model=AdminOverviewResponse)
def get_admin_overview(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    teacher = db.query(Teacher).filter(Teacher.user_id == current_user.id).first()
    if not teacher:
        teacher = Teacher(user_id=current_user.id, display_name=current_user.name)
        db.add(teacher)
        db.commit()
    return AdminOverviewResponse(
        materials_count=db.query(CourseMaterial).count(),
        students_count=db.query(User).count(),
        exam_papers_count=db.query(ExamPaper).count(),
        recent_progress=db.query(StudentProgress).order_by(StudentProgress.last_accessed.desc()).limit(10).all(),
    )
