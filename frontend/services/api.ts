/**
 * API Service — Axios client with JWT injection and typed methods.
 */

import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { supabase } from '@/lib/supabase';
import type {
  AuthToken, User, VocabularyListResponse, VocabularyItem,
  GrammarListResponse, JLPTQuestion, ExamSubmission, ExamResult,
  ConversationResponse, PronunciationResult, UserProgress, JLPTLevel,
} from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const PUBLIC_API_PATHS = ['/pronunciation/check', '/pronunciation/native-audio'];

const getRequestPath = (url?: string) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) {
    try {
      return new URL(url).pathname;
    } catch {
      return url;
    }
  }
  return url;
};

const isPublicApiPath = (url?: string) => {
  const path = getRequestPath(url);
  return PUBLIC_API_PATHS.some((publicPath) => path.startsWith(publicPath));
};

// ─────────────────────────────────────────────────────────────
// Axios instance with auth interceptor
// ─────────────────────────────────────────────────────────────

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  if (typeof window !== 'undefined') {
    if (isPublicApiPath(config.url)) {
      if (config.headers?.Authorization) {
        delete config.headers.Authorization;
      }
      return config;
    }
    let token = localStorage.getItem('jp_token');
    if (!token && supabase) {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token ?? null;
    }
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (
      err.response?.status === 401 &&
      typeof window !== 'undefined' &&
      !isPublicApiPath(err.config?.url)
    ) {
      localStorage.removeItem('jp_token');
      // Only force-redirect when there is no Supabase session either.
      // Otherwise the page-level guard (e.g. dashboard's auth gate) decides,
      // which avoids a /login ↔ /dashboard bounce loop on transient 401s.
      let hasSupabaseSession = false;
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        hasSupabaseSession = !!data.session;
      }
      if (!hasSupabaseSession && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// ─────────────────────────────────────────────────────────────
// Auth
// ─────────────────────────────────────────────────────────────

export const authApi = {
  register: (data: { name: string; email: string; password: string; jlpt_level?: string }) =>
    api.post<AuthToken>('/auth/register', data).then((r) => r.data),

  login: (email: string, password: string) =>
    api.post<AuthToken>('/auth/login', { email, password }).then((r) => r.data),

  me: () =>
    api.get<User>('/auth/me').then((r) => r.data),
};

// ─────────────────────────────────────────────────────────────
// Vocabulary
// ─────────────────────────────────────────────────────────────

export const vocabApi = {
  list: (params?: { level?: string; page?: number; page_size?: number; search?: string }) =>
    api.get<VocabularyListResponse>('/vocabulary', { params }).then((r) => r.data),

  get: (id: number) =>
    api.get<VocabularyItem>(`/vocabulary/${id}`).then((r) => r.data),

  random: (level?: string) =>
    api.get<VocabularyItem>('/vocabulary/random/word', { params: { level } }).then((r) => r.data),

  markComplete: (vocabId: number) =>
    api.post(`/progress/vocab/${vocabId}/complete`).then((r) => r.data),
};

// ─────────────────────────────────────────────────────────────
// Grammar
// ─────────────────────────────────────────────────────────────

export const grammarApi = {
  list: (params?: { level?: string; page?: number; page_size?: number }) =>
    api.get<GrammarListResponse>('/grammar', { params }).then((r) => r.data),

  get: (id: number) =>
    api.get(`/grammar/${id}`).then((r) => r.data),

  markComplete: (ruleId: number) =>
    api.post(`/progress/grammar/${ruleId}/complete`).then((r) => r.data),
};

// ─────────────────────────────────────────────────────────────
// JLPT Exam
// ─────────────────────────────────────────────────────────────

export const examApi = {
  getQuestions: (level: JLPTLevel, count = 10, type?: string) =>
    api.get<JLPTQuestion[]>('/jlpt/questions', { params: { level, count, type } }).then((r) => r.data),

  generateAiQuestion: (level: JLPTLevel, type = 'vocabulary', topic?: string) =>
    api.get<JLPTQuestion>('/jlpt/generate-ai-question', { params: { level, type, topic } }).then((r) => r.data),

  submitExam: (submission: ExamSubmission) =>
    api.post<ExamResult>('/jlpt/submit', submission).then((r) => r.data),

  getHistory: () =>
    api.get('/jlpt/history').then((r) => r.data),
};

// ─────────────────────────────────────────────────────────────
// Conversation
// ─────────────────────────────────────────────────────────────

export const conversationApi = {
  text: (payload: {
    text: string;
    level?: string;
    topic?: string;
    history?: { role: string; content: string }[];
    mode?: string;
  }) =>
    api.post<ConversationResponse>('/conversation/text', payload).then((r) => r.data),

  keyword: (payload: { keywords: string; level?: string; topic?: string }) =>
    api.post<ConversationResponse>('/conversation/keyword', payload).then((r) => r.data),

  speech: (audioBlob: Blob, level = 'N4', topic?: string) => {
    const form = new FormData();
    form.append('audio', audioBlob, 'audio.webm');
    form.append('level', level);
    if (topic) form.append('topic', topic);
    return api.post<ConversationResponse>('/conversation/speech', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
};

// ─────────────────────────────────────────────────────────────
// Pronunciation
// ─────────────────────────────────────────────────────────────

export const pronunciationApi = {
  check: (audioBlob: Blob, targetWord: string) => {
    const form = new FormData();
    form.append('audio', audioBlob, 'audio.webm');
    form.append('target_word', targetWord);
    return api.post<PronunciationResult>('/pronunciation/check', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },

  getNativeAudio: (word: string, slow = false) =>
    api.get<{ audio_url: string; word: string }>('/pronunciation/native-audio', {
      params: { word, slow },
    }).then((r) => r.data),
};

// ─────────────────────────────────────────────────────────────
// Progress
// ─────────────────────────────────────────────────────────────

export const progressApi = {
  get: () =>
    api.get<UserProgress>('/progress/user').then((r) => r.data),
};

export default api;
