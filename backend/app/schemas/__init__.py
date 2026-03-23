"""
Pydantic v2 schemas for request/response validation.
"""

from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, EmailStr, Field, field_validator


# ─────────────────────────────────────────────────────────────
# Auth Schemas
# ─────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=100)
    jlpt_level: str = Field(default="N5")


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    jlpt_level: str
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ─────────────────────────────────────────────────────────────
# Vocabulary Schemas
# ─────────────────────────────────────────────────────────────

class VocabularyOut(BaseModel):
    id: int
    word: str
    reading: str
    meaning_en: str
    meaning_tanglish: Optional[str]
    example_sentence: Optional[str]
    example_reading: Optional[str]
    example_meaning: Optional[str]
    level: str
    audio_url: Optional[str]
    part_of_speech: Optional[str]

    model_config = {"from_attributes": True}


class VocabularyCreate(BaseModel):
    word: str
    reading: str
    meaning_en: str
    meaning_tanglish: Optional[str] = None
    example_sentence: Optional[str] = None
    example_reading: Optional[str] = None
    example_meaning: Optional[str] = None
    level: str
    part_of_speech: Optional[str] = None


class VocabularyListResponse(BaseModel):
    items: List[VocabularyOut]
    total: int
    page: int
    page_size: int
    level: Optional[str]


# ─────────────────────────────────────────────────────────────
# Grammar Schemas
# ─────────────────────────────────────────────────────────────

class GrammarRuleOut(BaseModel):
    id: int
    rule: str
    meaning: str
    explanation_en: str
    explanation_tanglish: Optional[str]
    formation: Optional[str]
    example_sentence: str
    example_reading: Optional[str]
    example_meaning: Optional[str]
    level: str

    model_config = {"from_attributes": True}


class GrammarListResponse(BaseModel):
    items: List[GrammarRuleOut]
    total: int
    level: Optional[str]


# ─────────────────────────────────────────────────────────────
# JLPT Question Schemas
# ─────────────────────────────────────────────────────────────

class JLPTQuestionOut(BaseModel):
    id: int
    question: str
    question_reading: Optional[str]
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    level: str
    type: str
    audio_url: Optional[str]
    # correct_answer intentionally omitted from GET list

    model_config = {"from_attributes": True}


class JLPTQuestionWithAnswer(JLPTQuestionOut):
    correct_answer: str
    explanation: Optional[str]


class ExamSubmission(BaseModel):
    level: str
    answers: List[dict]  # [{question_id, selected_answer}]
    time_taken_seconds: Optional[int] = None


class ExamResult(BaseModel):
    score: float
    total_questions: int
    correct_answers: int
    answers_detail: List[dict]
    level: str
    time_taken_seconds: Optional[int]


# ─────────────────────────────────────────────────────────────
# Conversation Schemas
# ─────────────────────────────────────────────────────────────

class ConversationMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str


class SpeechConversationRequest(BaseModel):
    """For keyword/text-based conversation (audio handled via multipart)"""
    text: Optional[str] = None
    level: str = Field(default="N4")
    topic: Optional[str] = None
    history: Optional[List[ConversationMessage]] = Field(default_factory=list)
    mode: str = Field(default="text")  # "text", "keyword", "speech"


class ConversationResponse(BaseModel):
    jp: str
    en: str
    tanglish: str
    audio_url: Optional[str] = None
    vocab_highlights: Optional[List[dict]] = None
    grammar_notes: Optional[List[str]] = None


class KeywordConversationRequest(BaseModel):
    keywords: str = Field(..., description="Space-separated keywords like 'restaurant order food'")
    level: str = Field(default="N4")
    topic: Optional[str] = None


# ─────────────────────────────────────────────────────────────
# Pronunciation Schemas
# ─────────────────────────────────────────────────────────────

class PronunciationResult(BaseModel):
    score: float                        # 0–100
    feedback: str                       # "Excellent" | "Good" | "Needs Improvement"
    phoneme_scores: List[dict]          # [{phoneme, score, status}]
    user_transcript: Optional[str]
    target_word: str
    suggestions: Optional[str]


# ─────────────────────────────────────────────────────────────
# Progress Schemas
# ─────────────────────────────────────────────────────────────

class ProgressOut(BaseModel):
    user_id: int
    vocab_completed_count: int
    grammar_completed_count: int
    practice_scores: List[Any]
    conversation_count: int
    pronunciation_attempts: int
    streak_days: int
    last_activity: Optional[datetime]

    model_config = {"from_attributes": True}
