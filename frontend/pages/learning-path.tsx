import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

import AppLayout from '@/components/layout/AppLayout';
import { lmsApi } from '@/services/lms';
import type { LearningPathOverview } from '@/types';

export default function LearningPathPage() {
  const router = useRouter();
  const [data, setData] = useState<LearningPathOverview | null>(null);

  useEffect(() => {
    lmsApi.getLearningPath().then(setData).catch(() => undefined);
  }, []);

  return (
    <AppLayout>
      <div style={{ padding: '24px 28px', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ fontSize: 24, fontWeight: 800 }}>Learning Path</div>
        <div style={{ color: 'var(--muted)', marginTop: 6 }}>A structured beginner-to-N5 pathway with scripts, skills, and exams.</div>
      </div>

      <div style={{ padding: 28, display: 'grid', gap: 18 }}>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 22 }}>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 10 }}>Progress Overview</div>
          <div style={{ height: 14, borderRadius: 999, background: 'var(--surface2)', overflow: 'hidden', marginBottom: 10 }}>
            <div style={{ width: `${data?.progress_percent ?? 0}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent), var(--accent2))' }} />
          </div>
          <div style={{ color: 'var(--muted)' }}>{data?.completed_modules ?? 0} modules completed • Next suggested lesson: {data?.next_lesson_title || 'Japanese Basics'}</div>
        </div>

        <div style={{ display: 'grid', gap: 14 }}>
          {(data?.modules || []).map((module, index) => (
            <button
              key={module.slug}
              onClick={() => {
                const routeMap: Record<string, string> = {
                  hiragana: '/learn/hiragana',
                  katakana: '/learn/katakana',
                  'kanji-introduction': '/learn/kanji',
                  'jlpt-n5-vocabulary': '/jlpt/n5/vocabulary',
                  'jlpt-n5-grammar': '/jlpt/n5/grammar',
                  'previous-year-question-papers': '/exam/previous-papers',
                  'practice-tests': '/practice-tests',
                };
                router.push(routeMap[module.slug] || '/dashboard');
              }}
              style={{ display: 'grid', gridTemplateColumns: '64px 1fr 180px', gap: 18, alignItems: 'center', borderRadius: 18, border: '1px solid var(--border)', background: 'var(--surface)', padding: 20, cursor: 'pointer', textAlign: 'left' }}
            >
              <div style={{ width: 52, height: 52, borderRadius: '50%', background: index < 4 ? 'rgba(232,64,64,0.15)' : 'rgba(74,158,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>{index + 1}</div>
              <div>
                <div style={{ fontSize: 19, fontWeight: 800, marginBottom: 6 }}>{module.name}</div>
                <div style={{ color: 'var(--muted)', marginBottom: 10 }}>{module.description}</div>
                <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 12, color: 'var(--accent2)' }}>{module.estimated_minutes} mins</div>
              </div>
              <div>
                <div style={{ textTransform: 'uppercase', letterSpacing: 2, fontSize: 11, color: module.status === 'completed' ? 'var(--success)' : module.status === 'in_progress' ? 'var(--accent2)' : 'var(--muted)', marginBottom: 10 }}>{module.status.replace('_', ' ')}</div>
                <div style={{ height: 10, borderRadius: 999, background: 'var(--surface2)', overflow: 'hidden' }}>
                  <div style={{ width: `${module.progress_percent}%`, height: '100%', background: module.status === 'completed' ? 'var(--success)' : 'var(--accent)' }} />
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
