"""Grammar API — list rules filtered by JLPT level."""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models import GrammarRule, User
from app.schemas import GrammarRuleOut, GrammarListResponse
from app.services.dependencies import get_current_user

router = APIRouter()


@router.get("", response_model=GrammarListResponse)
def list_grammar(
    level: Optional[str] = Query(None, description="Filter by JLPT level: N5, N4, N3, N2"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """List grammar rules, optionally filtered by JLPT level."""
    query = db.query(GrammarRule)
    if level:
        query = query.filter(GrammarRule.level == level)

    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()

    return GrammarListResponse(
        items=[GrammarRuleOut.model_validate(g) for g in items],
        total=total,
        level=level,
    )


@router.get("/{rule_id}", response_model=GrammarRuleOut)
def get_grammar_rule(
    rule_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    rule = db.query(GrammarRule).filter(GrammarRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Grammar rule not found")
    return rule
