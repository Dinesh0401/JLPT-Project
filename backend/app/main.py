"""
AI Japanese Learning Platform — FastAPI Backend
Main application entry point
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.database.session import engine
from app.models import Base
from app.api import auth, vocabulary, grammar, jlpt, conversation, pronunciation, progress

# Create tables on startup
Base.metadata.create_all(bind=engine)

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


@app.get("/", tags=["Health"])
async def root():
    return {"status": "ok", "message": "AI Japanese Learning Platform API"}


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy", "version": "1.0.0"}
