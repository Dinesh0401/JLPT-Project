"""
SQLAlchemy ORM models for the Japanese Learning Platform.
All database tables are defined here.
"""

from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Text, DateTime, ForeignKey,
    Float, Boolean, JSON, Enum as SAEnum
)
from sqlalchemy.orm import relationship, declarative_base
import enum

Base = declarative_base()


def utc_now():
    return datetime.now(timezone.utc)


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


class ProgressStatus(str, enum.Enum):
    not_started = "not_started"
    in_progress = "in_progress"
    completed = "completed"


class MaterialType(str, enum.Enum):
    vocabulary = "vocabulary"
    grammar = "grammar"
    exam_paper = "exam_paper"
    visual_memory = "visual_memory"
    lesson = "lesson"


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
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)
    is_active = Column(Boolean, default=True)

    # Relationships
    progress = relationship("LearningProgress", back_populates="user", uselist=False)
    exam_results = relationship("ExamResult", back_populates="user")
    conversation_sessions = relationship("ConversationSession", back_populates="user")
    student_progress_rows = relationship("StudentProgress", back_populates="user")
    practice_attempts = relationship("PracticeAttempt", back_populates="user")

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
    created_at = Column(DateTime, default=utc_now)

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
    created_at = Column(DateTime, default=utc_now)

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
    created_at = Column(DateTime, default=utc_now)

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
    points = Column(Integer, default=0)
    badges = Column(JSON, default=list)
    weekly_study_minutes = Column(Integer, default=0)
    vocabulary_mastery = Column(Float, default=0.0)
    accuracy_history = Column(JSON, default=list)
    last_activity = Column(DateTime, default=utc_now)
    created_at = Column(DateTime, default=utc_now)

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
    completed_at = Column(DateTime, default=utc_now)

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
    started_at = Column(DateTime, default=utc_now)
    ended_at = Column(DateTime, nullable=True)

    # Relationships
    user = relationship("User", back_populates="conversation_sessions")

    def __repr__(self):
        return f"<ConversationSession id={self.id} user_id={self.user_id}>"


class StudentProgress(Base):
    __tablename__ = "student_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    module_name = Column(String(200), nullable=False, index=True)
    lesson_id = Column(String(100), nullable=False)
    status = Column(SAEnum(ProgressStatus), default=ProgressStatus.not_started, nullable=False)
    score = Column(Float, default=0.0)
    last_accessed = Column(DateTime, default=utc_now)

    user = relationship("User", back_populates="student_progress_rows")


class Teacher(Base):
    __tablename__ = "teachers"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    display_name = Column(String(100), nullable=False)
    bio = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now)


class CourseMaterial(Base):
    __tablename__ = "course_materials"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    module_name = Column(String(200), nullable=False, index=True)
    lesson_number = Column(Integer, nullable=True)
    jlpt_level = Column(String(10), nullable=True)
    material_type = Column(SAEnum(MaterialType), nullable=False)
    content = Column(JSON, default=dict)
    created_by = Column(Integer, ForeignKey("teachers.id"), nullable=True)
    created_at = Column(DateTime, default=utc_now)


class ExamPaper(Base):
    __tablename__ = "exam_papers"

    id = Column(Integer, primary_key=True, index=True)
    year = Column(Integer, nullable=False, index=True)
    jlpt_level = Column(String(10), nullable=False, index=True)
    section = Column(String(50), nullable=False, index=True)
    question = Column(Text, nullable=False)
    options = Column(JSON, default=dict)
    correct_answer = Column(String(20), nullable=False)
    explanation = Column(Text, nullable=True)


class PracticeAttempt(Base):
    __tablename__ = "practice_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    jlpt_level = Column(String(10), nullable=False)
    section = Column(String(50), nullable=False)
    question_count = Column(Integer, default=0)
    score = Column(Float, default=0.0)
    started_at = Column(DateTime, default=utc_now)
    completed_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="practice_attempts")
    answers = relationship("PracticeAnswer", back_populates="attempt")


class PracticeAnswer(Base):
    __tablename__ = "practice_answers"

    id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("practice_attempts.id"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("jlpt_questions.id"), nullable=True)
    exam_paper_id = Column(Integer, ForeignKey("exam_papers.id"), nullable=True)
    question_text = Column(Text, nullable=False)
    selected_answer = Column(String(20), nullable=False)
    correct_answer = Column(String(20), nullable=False)
    is_correct = Column(Boolean, default=False)

    attempt = relationship("PracticeAttempt", back_populates="answers")


# ─────────────────────────────────────────────────────────────
# Spaced Repetition System
# ─────────────────────────────────────────────────────────────

class ReviewCard(Base):
    """Spaced repetition review card for vocabulary"""
    __tablename__ = "review_cards"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    vocab_id = Column(Integer, ForeignKey("vocabulary.id"), nullable=False, index=True)

    # Spaced Repetition Fields
    interval = Column(Integer, default=1)  # Days until next review
    ease_factor = Column(Float, default=2.5)  # Difficulty factor (2.5 = default)
    repetitions = Column(Integer, default=0)  # Number of successful reviews
    next_review = Column(DateTime, default=utc_now)  # When to review next
    last_reviewed = Column(DateTime, nullable=True)
    quality = Column(Integer, default=0)  # Quality of review (0-5 scale)

    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    vocab = relationship("Vocabulary")
    user = relationship("User")

    def __repr__(self):
        return f"<ReviewCard user_id={self.user_id} vocab_id={self.vocab_id} next={self.next_review}>"


class AchievementBadge(Base):
    """Achievement/Badge system for gamification"""
    __tablename__ = "achievement_badges"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, unique=True)
    description = Column(Text, nullable=False)
    icon = Column(String(50), nullable=True)  # emoji or icon identifier
    category = Column(String(50), nullable=False)  # "vocabulary", "grammar", "practice", "streak", etc.
    criteria = Column(JSON, default=dict)  # {requirement_type: value}
    points_reward = Column(Integer, default=50)
    created_at = Column(DateTime, default=utc_now)

    def __repr__(self):
        return f"<AchievementBadge name={self.name}>"


class UserAchievement(Base):
    """User's earned achievements"""
    __tablename__ = "user_achievements"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    badge_id = Column(Integer, ForeignKey("achievement_badges.id"), nullable=False, index=True)
    earned_at = Column(DateTime, default=utc_now)
    progress = Column(Float, default=1.0)  # 1.0 = fully earned

    user = relationship("User")
    badge = relationship("AchievementBadge")

    def __repr__(self):
        return f"<UserAchievement user_id={self.user_id} badge_id={self.badge_id}>"


class DailyChallenge(Base):
    """Daily challenges for motivation"""
    __tablename__ = "daily_challenges"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(DateTime, nullable=False, index=True)  # Date of challenge
    challenge_type = Column(String(50), nullable=False)  # "vocabulary", "grammar", "pronunciation", "conversation"
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    target = Column(Integer, default=10)  # e.g., complete 10 words
    points_reward = Column(Integer, default=100)
    created_at = Column(DateTime, default=utc_now)

    def __repr__(self):
        return f"<DailyChallenge date={self.date} type={self.challenge_type}>"


class UserChallengeProgress(Base):
    """Track user progress on daily challenges"""
    __tablename__ = "user_challenge_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    challenge_id = Column(Integer, ForeignKey("daily_challenges.id"), nullable=False, index=True)
    progress = Column(Integer, default=0)  # Current progress toward target
    completed_at = Column(DateTime, nullable=True)
    is_completed = Column(Boolean, default=False)

    user = relationship("User")
    challenge = relationship("DailyChallenge")

    def __repr__(self):
        return f"<UserChallengeProgress user_id={self.user_id} challenge_id={self.challenge_id}>"
