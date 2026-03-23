-- ============================================================
-- Supabase Database Schema for Japanese Learning Platform
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE jlpt_level AS ENUM ('N5', 'N4', 'N3', 'N2', 'N1');
CREATE TYPE question_type AS ENUM ('vocabulary', 'grammar', 'listening', 'reading');

-- ============================================================
-- USER PROFILE TABLE (extends Supabase auth.users)
-- ============================================================

CREATE TABLE public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    jlpt_level jlpt_level DEFAULT 'N5',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Policies: Users can only read/update their own profile
CREATE POLICY "Users can view own profile"
    ON public.user_profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON public.user_profiles FOR UPDATE
    USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
    ON public.user_profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- ============================================================
-- VOCABULARY TABLE
-- ============================================================

CREATE TABLE public.vocabulary (
    id SERIAL PRIMARY KEY,
    word TEXT NOT NULL,
    reading TEXT NOT NULL,
    meaning_en TEXT NOT NULL,
    meaning_tanglish TEXT,
    example_sentence TEXT,
    example_reading TEXT,
    example_meaning TEXT,
    level jlpt_level NOT NULL,
    audio_url TEXT,
    part_of_speech TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_vocabulary_level ON public.vocabulary(level);
CREATE INDEX idx_vocabulary_word ON public.vocabulary(word);

-- Enable RLS
ALTER TABLE public.vocabulary ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can read vocabulary (authenticated users)
CREATE POLICY "Authenticated users can view vocabulary"
    ON public.vocabulary FOR SELECT
    USING (auth.role() = 'authenticated');

-- ============================================================
-- GRAMMAR RULES TABLE
-- ============================================================

CREATE TABLE public.grammar_rules (
    id SERIAL PRIMARY KEY,
    rule TEXT NOT NULL,
    meaning TEXT NOT NULL,
    explanation_en TEXT NOT NULL,
    explanation_tanglish TEXT,
    formation TEXT,
    example_sentence TEXT NOT NULL,
    example_reading TEXT,
    example_meaning TEXT,
    level jlpt_level NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_grammar_level ON public.grammar_rules(level);
CREATE INDEX idx_grammar_rule ON public.grammar_rules(rule);

-- Enable RLS
ALTER TABLE public.grammar_rules ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can read grammar (authenticated users)
CREATE POLICY "Authenticated users can view grammar"
    ON public.grammar_rules FOR SELECT
    USING (auth.role() = 'authenticated');

-- ============================================================
-- JLPT QUESTIONS TABLE
-- ============================================================

CREATE TABLE public.jlpt_questions (
    id SERIAL PRIMARY KEY,
    question TEXT NOT NULL,
    question_reading TEXT,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_answer CHAR(1) NOT NULL CHECK (correct_answer IN ('A', 'B', 'C', 'D')),
    explanation TEXT,
    level jlpt_level NOT NULL,
    type question_type NOT NULL,
    audio_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_jlpt_level ON public.jlpt_questions(level);
CREATE INDEX idx_jlpt_type ON public.jlpt_questions(type);

-- Enable RLS
ALTER TABLE public.jlpt_questions ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can view questions
CREATE POLICY "Authenticated users can view questions"
    ON public.jlpt_questions FOR SELECT
    USING (auth.role() = 'authenticated');

-- ============================================================
-- LEARNING PROGRESS TABLE
-- ============================================================

CREATE TABLE public.learning_progress (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    vocab_completed INTEGER[] DEFAULT '{}',
    grammar_completed INTEGER[] DEFAULT '{}',
    practice_scores JSONB DEFAULT '[]',
    conversation_count INTEGER DEFAULT 0,
    pronunciation_attempts INTEGER DEFAULT 0,
    streak_days INTEGER DEFAULT 0,
    last_activity TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

CREATE INDEX idx_progress_user ON public.learning_progress(user_id);

-- Enable RLS
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;

-- Policies: Users can only access their own progress
CREATE POLICY "Users can view own progress"
    ON public.learning_progress FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can update own progress"
    ON public.learning_progress FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own progress"
    ON public.learning_progress FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- EXAM RESULTS TABLE
-- ============================================================

CREATE TABLE public.exam_results (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    level jlpt_level NOT NULL,
    score DECIMAL(5,2) NOT NULL,
    total_questions INTEGER NOT NULL,
    correct_answers INTEGER NOT NULL,
    answers_detail JSONB DEFAULT '[]',
    time_taken_seconds INTEGER,
    completed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_exam_user ON public.exam_results(user_id);
CREATE INDEX idx_exam_level ON public.exam_results(level);

-- Enable RLS
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;

-- Policies: Users can only access their own exam results
CREATE POLICY "Users can view own results"
    ON public.exam_results FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own results"
    ON public.exam_results FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- CONVERSATION SESSIONS TABLE
-- ============================================================

CREATE TABLE public.conversation_sessions (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    topic TEXT,
    messages JSONB DEFAULT '[]',
    level jlpt_level,
    audio_url TEXT,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    ended_at TIMESTAMPTZ
);

CREATE INDEX idx_conversation_user ON public.conversation_sessions(user_id);

-- Enable RLS
ALTER TABLE public.conversation_sessions ENABLE ROW LEVEL SECURITY;

-- Policies: Users can only access their own conversations
CREATE POLICY "Users can view own conversations"
    ON public.conversation_sessions FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own conversations"
    ON public.conversation_sessions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own conversations"
    ON public.conversation_sessions FOR UPDATE
    USING (auth.uid() = user_id);

-- ============================================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_profiles_updated_at
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- FUNCTION: Auto-create user profile on signup
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.user_profiles (id, name, jlpt_level)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'name', 'User'),
        COALESCE((NEW.raw_user_meta_data->>'jlpt_level')::jlpt_level, 'N5')
    );

    -- Also create learning progress record
    INSERT INTO public.learning_progress (user_id)
    VALUES (NEW.id);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger: Auto-create profile when user signs up
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- SAMPLE DATA (Optional - for testing)
-- ============================================================

-- Insert some sample vocabulary
INSERT INTO public.vocabulary (word, reading, meaning_en, level, part_of_speech) VALUES
    ('こんにちは', 'konnichiwa', 'Hello, Good afternoon', 'N5', 'greeting'),
    ('ありがとう', 'arigatou', 'Thank you', 'N5', 'expression'),
    ('学生', 'gakusei', 'Student', 'N5', 'noun'),
    ('食べる', 'taberu', 'To eat', 'N5', 'verb'),
    ('美しい', 'utsukushii', 'Beautiful', 'N5', 'adjective');

-- Insert some sample grammar rules
INSERT INTO public.grammar_rules (rule, meaning, explanation_en, example_sentence, level) VALUES
    ('です', 'is, am, are', 'Polite copula used to state facts', '私は学生です', 'N5'),
    ('〜ます', 'Polite verb ending', 'Makes verbs polite', '食べます', 'N5'),
    ('〜ません', 'Negative polite verb', 'Polite negative form of verbs', '食べません', 'N5');

-- Insert some sample JLPT questions
INSERT INTO public.jlpt_questions (question, option_a, option_b, option_c, option_d, correct_answer, level, type) VALUES
    ('こんにちは means:', 'Goodbye', 'Hello/Good afternoon', 'Good morning', 'Good night', 'B', 'N5', 'vocabulary'),
    ('The polite form of 食べる (to eat) is:', '食べました', '食べます', '食べません', '食べたい', 'B', 'N5', 'grammar');

-- ============================================================
-- DONE! Your database schema is ready!
-- ============================================================
