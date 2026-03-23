"""
SQLAlchemy ORM models for the Japanese Learning Platform.
All database tables are defined here.
"""

from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Text, DateTime, ForeignKey,
    Float, Boolean, JSON, Enum as SAEnum
)
from sqlalchemy.orm import relationship, declarative_base
import enum

Base = declarative_base()


# ─────────────────────────────────────────────────────────────
# Enums
# ─────────────────────────────────────────────────────────────

class JLPTLevel(str, enum.Enum):
    N5 = "N5"
    N4 = "N4"
    N3 = "N3"
    N2 = "N2"
    N1 = "N1"


class QuestionType(str, enum.Enum):
    vocabulary = "vocabulary"
    grammar = "grammar"
    listening = "listening"
    reading = "reading"


# ─────────────────────────────────────────────────────────────
# Users
# ─────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    jlpt_level = Column(SAEnum(JLPTLevel), default=JLPTLevel.N5)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    is_active = Column(Boolean, default=True)

    # Relationships
    progress = relationship("LearningProgress", back_populates="user", uselist=False)
    exam_results = relationship("ExamResult", back_populates="user")
    conversation_sessions = relationship("ConversationSession", back_populates="user")

    def __repr__(self):
        return f"<User id={self.id} email={self.email}>"


# ─────────────────────────────────────────────────────────────
# Vocabulary
# ─────────────────────────────────────────────────────────────

class Vocabulary(Base):
    __tablename__ = "vocabulary"

    id = Column(Integer, primary_key=True, index=True)
    word = Column(String(100), nullable=False, index=True)
    reading = Column(String(200), nullable=False)       # Hiragana/Furigana
    meaning_en = Column(Text, nullable=False)
    meaning_tanglish = Column(Text, nullable=True)      # Tamil+English explanation
    example_sentence = Column(Text, nullable=True)
    example_reading = Column(Text, nullable=True)
    example_meaning = Column(Text, nullable=True)
    level = Column(SAEnum(JLPTLevel), nullable=False, index=True)
    audio_url = Column(String(500), nullable=True)
    part_of_speech = Column(String(50), nullable=True)  # noun, verb, adj, etc.
    created_at = Column(DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<Vocabulary id={self.id} word={self.word} level={self.level}>"


# ─────────────────────────────────────────────────────────────
# Grammar
# ─────────────────────────────────────────────────────────────

class GrammarRule(Base):
    __tablename__ = "grammar_rules"

    id = Column(Integer, primary_key=True, index=True)
    rule = Column(String(200), nullable=False, index=True)      # e.g. 〜てください
    meaning = Column(String(200), nullable=False)
    explanation_en = Column(Text, nullable=False)
    explanation_tanglish = Column(Text, nullable=True)
    formation = Column(Text, nullable=True)                      # How to form the grammar
    example_sentence = Column(Text, nullable=False)
    example_reading = Column(Text, nullable=True)
    example_meaning = Column(Text, nullable=True)
    level = Column(SAEnum(JLPTLevel), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<GrammarRule id={self.id} rule={self.rule}>"


# ─────────────────────────────────────────────────────────────
# JLPT Questions
# ─────────────────────────────────────────────────────────────

class JLPTQuestion(Base):
    __tablename__ = "jlpt_questions"

    id = Column(Integer, primary_key=True, index=True)
    question = Column(Text, nullable=False)
    question_reading = Column(Text, nullable=True)
    option_a = Column(String(300), nullable=False)
    option_b = Column(String(300), nullable=False)
    option_c = Column(String(300), nullable=False)
    option_d = Column(String(300), nullable=False)
    correct_answer = Column(String(1), nullable=False)           # "A", "B", "C", or "D"
    explanation = Column(Text, nullable=True)
    level = Column(SAEnum(JLPTLevel), nullable=False, index=True)
    type = Column(SAEnum(QuestionType), nullable=False, index=True)
    audio_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<JLPTQuestion id={self.id} level={self.level} type={self.type}>"


# ─────────────────────────────────────────────────────────────
# Learning Progress
# ─────────────────────────────────────────────────────────────

class LearningProgress(Base):
    __tablename__ = "learning_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    vocab_completed = Column(JSON, default=list)        # list of vocab IDs
    grammar_completed = Column(JSON, default=list)      # list of grammar IDs
    practice_scores = Column(JSON, default=list)        # list of {level, score, date}
    conversation_count = Column(Integer, default=0)
    pronunciation_attempts = Column(Integer, default=0)
    streak_days = Column(Integer, default=0)
    last_activity = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="progress")

    def __repr__(self):
        return f"<LearningProgress user_id={self.user_id}>"


# ─────────────────────────────────────────────────────────────
# Exam Results
# ─────────────────────────────────────────────────────────────

class ExamResult(Base):
    __tablename__ = "exam_results"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    level = Column(SAEnum(JLPTLevel), nullable=False)
    score = Column(Float, nullable=False)                  # 0.0 – 100.0
    total_questions = Column(Integer, nullable=False)
    correct_answers = Column(Integer, nullable=False)
    answers_detail = Column(JSON, default=list)            # per-question breakdown
    time_taken_seconds = Column(Integer, nullable=True)
    completed_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="exam_results")

    def __repr__(self):
        return f"<ExamResult user_id={self.user_id} score={self.score} level={self.level}>"


# ─────────────────────────────────────────────────────────────
# Conversation Sessions
# ─────────────────────────────────────────────────────────────

class ConversationSession(Base):
    __tablename__ = "conversation_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    topic = Column(String(100), nullable=True)
    messages = Column(JSON, default=list)       # list of {role, jp, en, tanglish, timestamp}
    level = Column(SAEnum(JLPTLevel), nullable=True)
    audio_url = Column(String(500), nullable=True)
    started_at = Column(DateTime, default=datetime.utcnow)
    ended_at = Column(DateTime, nullable=True)

    # Relationships
    user = relationship("User", back_populates="conversation_sessions")

    def __repr__(self):
        return f"<ConversationSession id={self.id} user_id={self.user_id}>"
