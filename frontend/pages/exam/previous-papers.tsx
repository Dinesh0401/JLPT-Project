import { useEffect, useMemo, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import { lmsApi } from '@/services/lms';
import type { ExamPaperItem } from '@/types';

export default function PreviousPapersPage() {
  const [papers, setPapers] = useState<ExamPaperItem[]>([]);
  const [year, setYear] = useState<number | undefined>();
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(1800);
  const [result, setResult] = useState<any>(null);

  useEffect(() => { lmsApi.getExamPapers({ year, level: 'N5' }).then(setPapers).catch(() => undefined); }, [year]);
  useEffect(() => {
    const timer = setInterval(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, []);

  const years = useMemo(() => Array.from(new Set(papers.map((paper) => paper.year))), [papers]);

  return (
    <AppLayout>
      <div style={{ padding: '24px 28px', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ fontSize: 24, fontWeight: 800 }}>Previous Year Question Papers</div>
        <div style={{ color: 'var(--muted)', marginTop: 6 }}>Select a year, attempt full paper blocks, and review explanations with exam timing.</div>
      </div>
      <div style={{ padding: 28, display: 'grid', gap: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button onClick={() => setYear(undefined)} style={{ padding: '9px 14px', borderRadius: 999, border: '1px solid var(--border)', background: year ? 'transparent' : 'rgba(232,64,64,0.15)', color: 'var(--text)', cursor: 'pointer' }}>All Years</button>
            {years.map((value) => (
              <button key={value} onClick={() => setYear(value)} style={{ padding: '9px 14px', borderRadius: 999, border: '1px solid var(--border)', background: year === value ? 'rgba(232,64,64,0.15)' : 'transparent', color: 'var(--text)', cursor: 'pointer' }}>{value}</button>
            ))}
          </div>
          <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 20, color: 'var(--accent2)' }}>Timer {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}</div>
        </div>

        <div style={{ display: 'grid', gap: 14 }}>
          {papers.map((paper) => (
            <div key={paper.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
                <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--muted)' }}>{paper.year} • {paper.section}</div>
                <div style={{ color: 'var(--accent2)' }}>{paper.jlpt_level}</div>
              </div>
              <div style={{ fontSize: 20, marginBottom: 14 }}>{paper.question}</div>
              <div style={{ display: 'grid', gap: 10 }}>
                {Object.entries(paper.options).map(([key, value]) => (
                  <button key={key} onClick={() => setAnswers((prev) => ({ ...prev, [paper.id]: key }))} style={{ textAlign: 'left', padding: '12px 14px', borderRadius: 14, border: `1px solid ${answers[paper.id] === key ? 'var(--accent)' : 'var(--border)'}`, background: answers[paper.id] === key ? 'rgba(232,64,64,0.1)' : 'var(--surface2)', color: 'var(--text)', cursor: 'pointer' }}>
                    {key}. {value}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={() => lmsApi.submitExamPaperAttempt({ paper_ids: papers.map((paper) => paper.id), answers: Object.entries(answers).map(([paperId, selected_answer]) => ({ paper_id: Number(paperId), selected_answer })) }).then(setResult)}
          style={{ padding: '14px 18px', borderRadius: 14, border: 'none', background: 'var(--accent)', color: 'white', fontWeight: 800, cursor: 'pointer' }}
        >
          Submit Exam Simulation
        </button>

        {result && <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: 20 }}>Score: {result.score}% • Correct: {result.correct_answers}/{result.total_questions}</div>}
      </div>
    </AppLayout>
  );
}
