import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

import AppLayout from '@/components/layout/AppLayout';
import { useAuthStore } from '@/hooks/useAuthStore';
import { lmsApi } from '@/services/lms';
import type { DashboardSummary } from '@/types';

export default function DashboardPage() {
  const { user, isAuthenticated, loading } = useAuthStore();
  const router = useRouter();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
      return;
    }
    if (isAuthenticated) {
      lmsApi.getDashboardSummary().then(setSummary).catch(() => undefined);
    }
  }, [isAuthenticated, loading, router]);

  if (loading) return null;
  if (!user) return null;

  return (
    <AppLayout>
      <div style={{ padding: '24px 28px', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ fontSize: 24, fontWeight: 800 }}>Student Dashboard</div>
        <div style={{ color: 'var(--muted)', marginTop: 6 }}>Structured Japanese learning path with practice, AI support, and progress analytics.</div>
      </div>

      <div style={{ padding: 28, display: 'grid', gap: 24 }}>
        <div style={{ background: 'linear-gradient(135deg, rgba(232,64,64,0.18), rgba(245,166,35,0.16))', border: '1px solid rgba(245,166,35,0.15)', borderRadius: 24, padding: 28 }}>
          <div style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 44, marginBottom: 8 }}>日本語 LMS</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Welcome back, {user.name}</div>
          <div style={{ color: 'var(--muted)', maxWidth: 760 }}>
            Continue the guided path from basics to JLPT N5 practice. Your existing vocabulary, grammar, conversation, and pronunciation tools now sit inside a student-first LMS flow.
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          {[
            { label: 'Overall Progress', value: `${summary?.progress_percent ?? 0}%`, tone: 'var(--accent)' },
            { label: 'Points', value: String(summary?.points ?? 0), tone: 'var(--accent2)' },
            { label: 'Streak', value: `${summary?.streak_days ?? 0} days`, tone: 'var(--success)' },
            { label: 'Vocab Mastery', value: `${summary?.vocabulary_mastery ?? 0}%`, tone: 'var(--accent3)' },
          ].map((card) => (
            <div key={card.label} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: 20 }}>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--muted)', marginBottom: 10 }}>{card.label}</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: card.tone }}>{card.value}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 20 }}>
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 22 }}>
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 10 }}>Recommended Next Lesson</div>
            <div style={{ fontSize: 28, fontFamily: 'Noto Serif JP, serif', marginBottom: 8 }}>{summary?.recommended_next_lesson || 'Start the learning path'}</div>
            <div style={{ color: 'var(--muted)', marginBottom: 16 }}>Use the guided curriculum to complete scripts, N5 grammar, listening, and speaking in order.</div>
            <button onClick={() => router.push('/learning-path')} style={{ padding: '12px 18px', borderRadius: 12, border: 'none', background: 'var(--accent)', color: 'white', fontWeight: 700, cursor: 'pointer' }}>Open Learning Path</button>
          </div>

          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 22 }}>
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Badges</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {(summary?.badges?.length ? summary.badges : ['First Login', 'Practice Starter']).map((badge) => (
                <div key={badge} style={{ padding: '10px 14px', borderRadius: 999, border: '1px solid rgba(245,166,35,0.25)', background: 'rgba(245,166,35,0.08)' }}>
                  {badge}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 22 }}>
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Weekly Study Time</div>
            <div style={{ display: 'grid', gap: 12 }}>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => {
                const value = Math.max(20, (summary?.weekly_study_minutes ?? 140) / 7 + index * 6);
                return (
                  <div key={day} style={{ display: 'grid', gridTemplateColumns: '48px 1fr 44px', gap: 10, alignItems: 'center' }}>
                    <div style={{ color: 'var(--muted)' }}>{day}</div>
                    <div style={{ height: 10, borderRadius: 999, background: 'var(--surface2)', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, value)}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent), var(--accent2))' }} />
                    </div>
                    <div style={{ fontFamily: 'Space Mono, monospace', color: 'var(--muted)' }}>{Math.round(value)}m</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 22 }}>
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Leaderboard</div>
            <div style={{ display: 'grid', gap: 10 }}>
              {(summary?.leaderboard || []).map((row, index) => (
                <div key={`${row.name}-${index}`} style={{ display: 'grid', gridTemplateColumns: '28px 1fr 80px', gap: 10, alignItems: 'center', padding: '10px 12px', borderRadius: 14, background: 'var(--surface2)' }}>
                  <div style={{ color: 'var(--accent2)', fontWeight: 800 }}>#{index + 1}</div>
                  <div>{row.name}</div>
                  <div style={{ textAlign: 'right', fontFamily: 'Space Mono, monospace' }}>{row.points}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
