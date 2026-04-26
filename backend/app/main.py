"""
AI Japanese Learning Platform — FastAPI Backend
Main application entry point
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.database.session import engine
from sqlalchemy.orm import Session

from app.models import Base, CourseMaterial, ExamPaper, MaterialType, Vocabulary
from app.api import auth, vocabulary, grammar, jlpt, conversation, pronunciation, progress, lms, voice_agent
import json

# Create tables on startup
Base.metadata.create_all(bind=engine)


def seed_lms_data():
    db = Session(bind=engine)
    try:
        # Seed vocabulary from JSON
        if db.query(Vocabulary).count() == 0:
            try:
                with open("database/minna_no_nihongo_vocabulary.json", "r", encoding="utf-8") as f:
                    vocab_data = json.load(f)
                    for item in vocab_data:
                        # Map lesson to JLPT level (lessons 1-25 are N5)
                        level = "N5"
                        if item.get("lesson", 1) > 25:
                            level = "N4"
                        vocab = Vocabulary(
                            word=item.get("word", ""),
                            reading=item.get("reading", ""),
                            meaning_en=item.get("meaning_en", ""),
                            level=level,
                            part_of_speech=f"lesson-{item.get('lesson', 1)}"
                        )
                        db.add(vocab)
                    db.commit()
            except FileNotFoundError:
                pass

        if db.query(ExamPaper).count() == 0:
            db.add_all([
                ExamPaper(
                    year=2023,
                    jlpt_level="N5",
                    section="vocabulary",
                    question="What is the meaning of みず?",
                    options={"A": "water", "B": "fire", "C": "tree", "D": "wind"},
                    correct_answer="A",
                    explanation="みず means water.",
                ),
                ExamPaper(
                    year=2022,
                    jlpt_level="N5",
                    section="grammar",
                    question="Choose the correct particle: わたし __ がくせい です。",
                    options={"A": "が", "B": "は", "C": "を", "D": "に"},
                    correct_answer="B",
                    explanation="は marks the topic in a simple statement.",
                ),
            ])
        if db.query(CourseMaterial).count() == 0:
            db.add_all([
                CourseMaterial(
                    title="Hiragana Starter Pack",
                    module_name="Hiragana",
                    lesson_number=1,
                    jlpt_level="N5",
                    material_type=MaterialType.lesson,
                    content={"summary": "Core vowels and k-line characters"},
                ),
                CourseMaterial(
                    title="N5 Grammar Lesson 1",
                    module_name="JLPT N5 Grammar",
                    lesson_number=1,
                    jlpt_level="N5",
                    material_type=MaterialType.grammar,
                    content={"pattern": "N1 は N2 です"},
                ),
            ])
        db.commit()
    finally:
        db.close()


seed_lms_data()

app = FastAPI(
    title="AI Japanese Learning Platform API",
    description="Backend API for speech-to-speech Japanese learning with JLPT exam practice.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://frontend:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files for audio
os.makedirs("audio_storage", exist_ok=True)
app.mount("/audio", StaticFiles(directory="audio_storage"), name="audio")

# Routers
app.include_router(auth.router,           prefix="/auth",           tags=["Authentication"])
app.include_router(vocabulary.router,     prefix="/vocabulary",     tags=["Vocabulary"])
app.include_router(grammar.router,        prefix="/grammar",        tags=["Grammar"])
app.include_router(jlpt.router,           prefix="/jlpt",           tags=["JLPT Exam"])
app.include_router(conversation.router,   prefix="/conversation",   tags=["Conversation"])
app.include_router(pronunciation.router,  prefix="/pronunciation",  tags=["Pronunciation"])
app.include_router(progress.router,       prefix="/progress",       tags=["Progress"])
app.include_router(lms.router)
app.include_router(voice_agent.router,    tags=["Voice Agent"])


@app.get("/", tags=["Health"])
async def root():
    return {"status": "ok", "message": "AI Japanese Learning Platform API"}


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy", "version": "1.0.0"}
