import api from '@/services/api';
import type {
  AdminOverview,
  CharacterModuleData,
  DashboardSummary,
  ExamPaperItem,
  GrammarLesson,
  LearningPathOverview,
  PracticeTest,
  StudentProgressRow,
} from '@/types';

export const lmsApi = {
  getLearningPath: () => api.get<LearningPathOverview>('/lms/learning-path').then((r) => r.data),
  getStudentProgress: () => api.get<StudentProgressRow[]>('/lms/student-progress').then((r) => r.data),
  updateStudentProgress: (payload: { module_name: string; lesson_id: string; status: string; score?: number }) =>
    api.post<StudentProgressRow>('/lms/student-progress', payload).then((r) => r.data),
  getHiragana: () => api.get<CharacterModuleData>('/lms/modules/hiragana').then((r) => r.data),
  getKatakana: () => api.get<CharacterModuleData>('/lms/modules/katakana').then((r) => r.data),
  getKanji: () => api.get<CharacterModuleData>('/lms/modules/kanji').then((r) => r.data),
  getVisualMemory: () => api.get<{ items: CharacterModuleData['items'] }>('/lms/modules/visual-memory').then((r) => r.data),
  getN5Vocabulary: (category?: string) => api.get('/lms/jlpt/n5/vocabulary', { params: { category } }).then((r) => r.data),
  getN5Grammar: () => api.get<GrammarLesson[]>('/lms/jlpt/n5/grammar').then((r) => r.data),
  getExamPapers: (params?: { year?: number; level?: string; section?: string }) =>
    api.get<ExamPaperItem[]>('/lms/exam-papers', { params }).then((r) => r.data),
  submitExamPaperAttempt: (payload: { paper_ids: number[]; answers: Array<{ paper_id: number; selected_answer: string }> }) =>
    api.post('/lms/exam-papers/attempt', payload).then((r) => r.data),
  generatePracticeTest: (payload: { jlpt_level: string; number_of_questions: number; section: string }) =>
    api.post<PracticeTest>('/lms/practice-tests/generate', payload).then((r) => r.data),
  submitPracticeTest: (attemptId: number, payload: { answers: Array<{ question_id: number; selected_answer: string }> }) =>
    api.post(`/lms/practice-tests/${attemptId}/submit`, payload).then((r) => r.data),
  getDashboardSummary: () => api.get<DashboardSummary>('/lms/dashboard/summary').then((r) => r.data),
  getAdminOverview: () => api.get<AdminOverview>('/lms/admin/overview').then((r) => r.data),
};
