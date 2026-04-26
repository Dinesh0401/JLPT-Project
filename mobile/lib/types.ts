// ─────────────────────────────────────────────────────────────
// Shared types for the mobile app – ported from frontend/types
// ─────────────────────────────────────────────────────────────

export type JLPTLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

// Dashboard
export interface DashboardSummary {
  progress_percent: number;
  completed_lessons: string[];
  vocabulary_mastery: number;
  practice_scores: Array<{ type?: string; score: number; date: string }>;
  recommended_next_lesson?: string;
  weekly_study_minutes: number;
  accuracy_history: Array<{ date: string; score: number }>;
  points: number;
  badges: string[];
  streak_days: number;
  leaderboard: Array<{ name: string; points: number }>;
}

// Character modules (Hiragana / Katakana / Kanji)
export interface CharacterLessonItem {
  character?: string;
  kanji?: string;
  romaji?: string;
  meaning: string;
  example?: string;
  mnemonic?: string;
  onyomi?: string;
  kunyomi?: string;
  examples?: Array<{ word: string; meaning: string }>;
  image?: string;
  title?: string;
  memory_hint?: string;
  animation_caption?: string;
  youtube_id?: string;
}

export interface CharacterModuleData {
  title: string;
  subtitle: string;
  items: CharacterLessonItem[];
  quiz_modes: string[];
}

// Vocabulary
export interface VocabularyItem {
  id: number;
  word: string;
  reading: string;
  meaning_en: string;
  meaning_tanglish?: string;
  example_sentence?: string;
  example_reading?: string;
  example_meaning?: string;
  level: JLPTLevel;
  audio_url?: string;
  part_of_speech?: string;
}

// Grammar
export interface GrammarLesson {
  id: number;
  lesson_number: number;
  pattern: string;
  meaning: string;
  example: string;
  explanation: string;
  exercises: Array<{ prompt: string; answer: string }>;
}

// Learning Path
export interface LearningPathModule {
  slug: string;
  name: string;
  description: string;
  estimated_minutes: number;
  status: 'not_started' | 'in_progress' | 'completed';
  progress_percent: number;
  score: number;
}

export interface LearningPathOverview {
  modules: LearningPathModule[];
  completed_modules: number;
  progress_percent: number;
  next_lesson_slug?: string;
  next_lesson_title?: string;
}

// Exam Papers
export interface ExamPaperItem {
  id: number;
  year: number;
  jlpt_level: string;
  section: string;
  question: string;
  options: Record<string, string>;
  correct_answer: string;
  explanation?: string;
}

// Practice Tests
export interface PracticeTest {
  attempt_id: number;
  jlpt_level: string;
  section: string;
  questions: Array<{
    id: number;
    question: string;
    options: Record<string, string>;
    type: string;
  }>;
}

// Student Progress
export interface StudentProgressRow {
  id: number;
  user_id: number;
  module_name: string;
  lesson_id: string;
  status: 'not_started' | 'in_progress' | 'completed';
  score: number;
  last_accessed: string;
}

// Conversation
export interface ConversationResponse {
  jp: string;
  en: string;
  tanglish: string;
  audio_url?: string;
  vocab_highlights?: Array<{ word: string; reading: string; meaning: string }>;
  grammar_notes?: string[];
}

// Pronunciation
export interface PronunciationResult {
  score: number;
  feedback: string;
  phoneme_scores: Array<{ phoneme: string; score: number; status: 'good' | 'ok' | 'bad' }>;
  user_transcript?: string;
  target_word: string;
  suggestions?: string;
}
