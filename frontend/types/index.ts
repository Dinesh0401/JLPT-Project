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
