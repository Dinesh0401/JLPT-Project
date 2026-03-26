// ─────────────────────────────────────────────────────────────
// Auth
// ─────────────────────────────────────────────────────────────

export interface User {
  id: number;
  name: string;
  email: string;
  jlpt_level: JLPTLevel;
  created_at: string;
}

export interface AuthToken {
  access_token: string;
  token_type: string;
  user: User;
}

// ─────────────────────────────────────────────────────────────
// JLPT
// ─────────────────────────────────────────────────────────────

export type JLPTLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

// ─────────────────────────────────────────────────────────────
// Vocabulary
// ─────────────────────────────────────────────────────────────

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

export interface VocabularyListResponse {
  items: VocabularyItem[];
  total: number;
  page: number;
  page_size: number;
  level?: string;
}

// ─────────────────────────────────────────────────────────────
// Grammar
// ─────────────────────────────────────────────────────────────

export interface GrammarRule {
  id: number;
  rule: string;
  meaning: string;
  explanation_en: string;
  explanation_tanglish?: string;
  formation?: string;
  example_sentence: string;
  example_reading?: string;
  example_meaning?: string;
  level: JLPTLevel;
}

export interface GrammarListResponse {
  items: GrammarRule[];
  total: number;
  level?: string;
}

// ─────────────────────────────────────────────────────────────
// JLPT Questions
// ─────────────────────────────────────────────────────────────

export interface JLPTQuestion {
  id: number;
  question: string;
  question_reading?: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  level: JLPTLevel;
  type: 'vocabulary' | 'grammar' | 'listening' | 'reading';
  audio_url?: string;
}

export interface ExamAnswer {
  question_id: number;
  selected_answer: string;
}

export interface ExamSubmission {
  level: JLPTLevel;
  answers: ExamAnswer[];
  time_taken_seconds?: number;
}

export interface ExamResult {
  score: number;
  total_questions: number;
  correct_answers: number;
  answers_detail: Array<{
    question_id: number;
    question: string;
    selected: string;
    correct: string;
    is_correct: boolean;
    explanation?: string;
  }>;
  level: JLPTLevel;
  time_taken_seconds?: number;
}

// ─────────────────────────────────────────────────────────────
// Conversation
// ─────────────────────────────────────────────────────────────

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ConversationResponse {
  jp: string;
  en: string;
  tanglish: string;
  audio_url?: string;
  vocab_highlights?: Array<{ word: string; reading: string; meaning: string }>;
  grammar_notes?: string[];
}

export interface ChatMessage {
  id: string;
  type: 'user' | 'ai';
  text: string;
  jp?: string;
  en?: string;
  tanglish?: string;
  audio_url?: string;
  vocab_highlights?: ConversationResponse['vocab_highlights'];
  timestamp: Date;
}

// ─────────────────────────────────────────────────────────────
// Pronunciation
// ─────────────────────────────────────────────────────────────

export interface PronunciationResult {
  score: number;
  feedback: string;
  phoneme_scores: Array<{ phoneme: string; score: number; status: 'good' | 'ok' | 'bad' }>;
  user_transcript?: string;
  target_word: string;
  suggestions?: string;
}

// ─────────────────────────────────────────────────────────────
// Progress
// ─────────────────────────────────────────────────────────────

export interface UserProgress {
  user_id: number;
  vocab_completed_count: number;
  grammar_completed_count: number;
  practice_scores: Array<{ level: string; score: number; date: string }>;
  conversation_count: number;
  pronunciation_attempts: number;
  streak_days: number;
  last_activity?: string;
}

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

export interface StudentProgressRow {
  id: number;
  user_id: number;
  module_name: string;
  lesson_id: string;
  status: 'not_started' | 'in_progress' | 'completed';
  score: number;
  last_accessed: string;
}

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

export interface GrammarLesson {
  id: number;
  lesson_number: number;
  pattern: string;
  meaning: string;
  example: string;
  explanation: string;
  exercises: Array<{ prompt: string; answer: string }>;
}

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

export interface AdminOverview {
  materials_count: number;
  students_count: number;
  exam_papers_count: number;
  recent_progress: StudentProgressRow[];
}
