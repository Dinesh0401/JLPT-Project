-- ============================================================
-- AI Japanese Learning Platform — Database Schema
-- Migration: 001_initial_schema.sql
-- Run order: 1st
-- ============================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─────────────────────────────────────────────────────────────
-- Enums
-- ─────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE jlpt_level AS ENUM ('N5', 'N4', 'N3', 'N2', 'N1');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE question_type AS ENUM ('vocabulary', 'grammar', 'listening', 'reading');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────────────────────
-- Users
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    jlpt_level      jlpt_level DEFAULT 'N5',
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ─────────────────────────────────────────────────────────────
-- Vocabulary
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS vocabulary (
    id                  SERIAL PRIMARY KEY,
    word                VARCHAR(100) NOT NULL,
    reading             VARCHAR(200) NOT NULL,
    meaning_en          TEXT NOT NULL,
    meaning_tanglish    TEXT,
    example_sentence    TEXT,
    example_reading     TEXT,
    example_meaning     TEXT,
    level               jlpt_level NOT NULL,
    audio_url           VARCHAR(500),
    part_of_speech      VARCHAR(50),
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vocab_level ON vocabulary(level);
CREATE INDEX IF NOT EXISTS idx_vocab_word  ON vocabulary(word);

-- ─────────────────────────────────────────────────────────────
-- Grammar Rules
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS grammar_rules (
    id                      SERIAL PRIMARY KEY,
    rule                    VARCHAR(200) NOT NULL,
    meaning                 VARCHAR(200) NOT NULL,
    explanation_en          TEXT NOT NULL,
    explanation_tanglish    TEXT,
    formation               TEXT,
    example_sentence        TEXT NOT NULL,
    example_reading         TEXT,
    example_meaning         TEXT,
    level                   jlpt_level NOT NULL,
    created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_grammar_level ON grammar_rules(level);

-- ─────────────────────────────────────────────────────────────
-- JLPT Questions
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS jlpt_questions (
    id              SERIAL PRIMARY KEY,
    question        TEXT NOT NULL,
    question_reading TEXT,
    option_a        VARCHAR(300) NOT NULL,
    option_b        VARCHAR(300) NOT NULL,
    option_c        VARCHAR(300) NOT NULL,
    option_d        VARCHAR(300) NOT NULL,
    correct_answer  CHAR(1) NOT NULL CHECK (correct_answer IN ('A','B','C','D')),
    explanation     TEXT,
    level           jlpt_level NOT NULL,
    type            question_type NOT NULL,
    audio_url       VARCHAR(500),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_questions_level ON jlpt_questions(level);
CREATE INDEX IF NOT EXISTS idx_questions_type  ON jlpt_questions(type);

-- ─────────────────────────────────────────────────────────────
-- Learning Progress
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS learning_progress (
    id                      SERIAL PRIMARY KEY,
    user_id                 INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    vocab_completed         JSONB DEFAULT '[]',
    grammar_completed       JSONB DEFAULT '[]',
    practice_scores         JSONB DEFAULT '[]',
    conversation_count      INTEGER DEFAULT 0,
    pronunciation_attempts  INTEGER DEFAULT 0,
    streak_days             INTEGER DEFAULT 0,
    last_activity           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────
-- Exam Results
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS exam_results (
    id                  SERIAL PRIMARY KEY,
    user_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    level               jlpt_level NOT NULL,
    score               NUMERIC(5,2) NOT NULL,
    total_questions     INTEGER NOT NULL,
    correct_answers     INTEGER NOT NULL,
    answers_detail      JSONB DEFAULT '[]',
    time_taken_seconds  INTEGER,
    completed_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_exam_results_user ON exam_results(user_id);

-- ─────────────────────────────────────────────────────────────
-- Conversation Sessions
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS conversation_sessions (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    topic       VARCHAR(100),
    messages    JSONB DEFAULT '[]',
    level       jlpt_level,
    audio_url   VARCHAR(500),
    started_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ended_at    TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_conv_sessions_user ON conversation_sessions(user_id);

-- ─────────────────────────────────────────────────────────────
-- Updated-at trigger
-- ─────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
