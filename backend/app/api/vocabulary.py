"""Vocabulary API — list, filter by JLPT level, get single word."""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models import Vocabulary, User
from app.schemas import VocabularyOut, VocabularyCreate, VocabularyListResponse
from app.services.dependencies import get_current_user

router = APIRouter()


@router.get("", response_model=VocabularyListResponse)
def list_vocabulary(
    level: Optional[str] = Query(None, description="Filter by JLPT level: N5, N4, N3, N2"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search by word or meaning"),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """List vocabulary, optionally filtered by JLPT level."""
    query = db.query(Vocabulary)

    if level:
        query = query.filter(Vocabulary.level == level)

    if search:
        query = query.filter(
            Vocabulary.word.ilike(f"%{search}%") |
            Vocabulary.meaning_en.ilike(f"%{search}%") |
            Vocabulary.reading.ilike(f"%{search}%")
        )

    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()

    return VocabularyListResponse(
        items=[VocabularyOut.model_validate(v) for v in items],
        total=total,
        page=page,
        page_size=page_size,
        level=level,
    )


@router.get("/{vocab_id}", response_model=VocabularyOut)
def get_vocabulary(
    vocab_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Get a single vocabulary item by ID."""
    vocab = db.query(Vocabulary).filter(Vocabulary.id == vocab_id).first()
    if not vocab:
        raise HTTPException(status_code=404, detail="Vocabulary item not found")
    return vocab


@router.get("/random/word", response_model=VocabularyOut)
def get_random_word(
    level: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Get a random vocabulary word (for word of the day feature)."""
    from sqlalchemy.sql.expression import func
    query = db.query(Vocabulary)
    if level:
        query = query.filter(Vocabulary.level == level)
    word = query.order_by(func.random()).first()
    if not word:
        raise HTTPException(status_code=404, detail="No vocabulary found")
    return word


@router.post("", response_model=VocabularyOut, status_code=status.HTTP_201_CREATED)
def create_vocabulary(
    payload: VocabularyCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Add a new vocabulary item (admin use)."""
    vocab = Vocabulary(**payload.model_dump())
    db.add(vocab)
    db.commit()
    db.refresh(vocab)
    return vocab
