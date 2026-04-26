/**
 * React Query hooks for every backend endpoint.
 * One-file approach for simplicity — split later if it grows.
 */
import { useQuery, useMutation } from '@tanstack/react-query';
import api from './api';
import type {
  DashboardSummary,
  CharacterModuleData,
  GrammarLesson,
  VocabularyItem,
  LearningPathOverview,
  ExamPaperItem,
  PracticeTest,
  StudentProgressRow,
  PronunciationResult,
  ConversationResponse,
} from './types';

// ── Dashboard ──────────────────────────────────────────────
export const useDashboardSummary = () =>
  useQuery<DashboardSummary>({
    queryKey: ['dashboard-summary'],
    queryFn: () => api.get('/lms/dashboard/summary').then((r) => r.data),
    staleTime: 5 * 60_000,
  });

// ── Character Modules ──────────────────────────────────────
export const useHiragana = () =>
  useQuery<CharacterModuleData>({
    queryKey: ['hiragana'],
    queryFn: () => api.get('/lms/modules/hiragana').then((r) => r.data),
    staleTime: 30 * 60_000,
  });

export const useKatakana = () =>
  useQuery<CharacterModuleData>({
    queryKey: ['katakana'],
    queryFn: () => api.get('/lms/modules/katakana').then((r) => r.data),
    staleTime: 30 * 60_000,
  });

export const useKanji = () =>
  useQuery<CharacterModuleData>({
    queryKey: ['kanji'],
    queryFn: () => api.get('/lms/modules/kanji').then((r) => r.data),
    staleTime: 30 * 60_000,
  });

// ── Vocabulary ─────────────────────────────────────────────
export const useVocabulary = (category?: string) =>
  useQuery({
    queryKey: ['vocabulary', category],
    queryFn: () =>
      api.get('/lms/jlpt/n5/vocabulary', { params: { category } }).then((r) => r.data),
    staleTime: 15 * 60_000,
  });

// ── Grammar ────────────────────────────────────────────────
export const useGrammar = () =>
  useQuery<GrammarLesson[]>({
    queryKey: ['grammar'],
    queryFn: () => api.get('/lms/jlpt/n5/grammar').then((r) => r.data),
    staleTime: 30 * 60_000,
  });

// ── Learning Path ──────────────────────────────────────────
export const useLearningPath = () =>
  useQuery<LearningPathOverview>({
    queryKey: ['learning-path'],
    queryFn: () => api.get('/lms/learning-path').then((r) => r.data),
    staleTime: 5 * 60_000,
  });

// ── Exam Papers ────────────────────────────────────────────
export const useExamPapers = (params?: { year?: number; level?: string; section?: string }) =>
  useQuery<ExamPaperItem[]>({
    queryKey: ['exam-papers', params],
    queryFn: () => api.get('/lms/exam-papers', { params }).then((r) => r.data),
    staleTime: 10 * 60_000,
  });

export const useSubmitExamPaper = () =>
  useMutation({
    mutationFn: (payload: {
      paper_ids: number[];
      answers: Array<{ paper_id: number; selected_answer: string }>;
    }) => api.post('/lms/exam-papers/attempt', payload).then((r) => r.data),
  });

// ── Practice Tests ─────────────────────────────────────────
export const useGeneratePracticeTest = () =>
  useMutation<PracticeTest, Error, { jlpt_level: string; number_of_questions: number; section: string }>({
    mutationFn: (payload) =>
      api.post('/lms/practice-tests/generate', payload).then((r) => r.data),
  });

export const useSubmitPracticeTest = () =>
  useMutation({
    mutationFn: ({
      attemptId,
      answers,
    }: {
      attemptId: number;
      answers: Array<{ question_id: number; selected_answer: string }>;
    }) =>
      api.post(`/lms/practice-tests/${attemptId}/submit`, { answers }).then((r) => r.data),
  });

// ── Student Progress ───────────────────────────────────────
export const useStudentProgress = () =>
  useQuery<StudentProgressRow[]>({
    queryKey: ['student-progress'],
    queryFn: () => api.get('/lms/student-progress').then((r) => r.data),
    staleTime: 5 * 60_000,
  });

export const useUpdateProgress = () =>
  useMutation<
    StudentProgressRow,
    Error,
    { module_name: string; lesson_id: string; status: string; score?: number }
  >({
    mutationFn: (payload) =>
      api.post('/lms/student-progress', payload).then((r) => r.data),
  });

// ── Conversation ───────────────────────────────────────────
export const useSendTextConversation = () =>
  useMutation<ConversationResponse, Error, { text: string; jlpt_level: string }>({
    mutationFn: (payload) =>
      api.post('/conversation/text', payload).then((r) => r.data),
  });

export const useSendKeywordConversation = () =>
  useMutation<ConversationResponse, Error, { keywords: string[]; jlpt_level: string }>({
    mutationFn: (payload) =>
      api.post('/conversation/keyword', payload).then((r) => r.data),
  });

// ── Pronunciation ──────────────────────────────────────────
export const useCheckPronunciation = () =>
  useMutation<PronunciationResult, Error, FormData>({
    mutationFn: (formData) =>
      api
        .post('/pronunciation/check', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        .then((r) => r.data),
  });

export const useNativeAudio = (word: string) =>
  useQuery<{ audio_url: string }>({
    queryKey: ['native-audio', word],
    queryFn: () =>
      api.get('/pronunciation/native-audio', { params: { word } }).then((r) => r.data),
    enabled: !!word,
    staleTime: 60 * 60_000,
  });
