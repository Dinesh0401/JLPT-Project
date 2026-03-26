import { useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import { lmsApi } from '@/services/lms';
import type { PracticeTest } from '@/types';

export default function PracticeTestsPage() {
  const [test, setTest] = useState<PracticeTest | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [result, setResult] = useState<any>(null);
  const [config, setConfig] = useState({ jlpt_level: 'N5', number_of_questions: 5, section: 'mixed' });

  return (
    <AppLayout>
      <div style={{ padding: '24px 28px', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ fontSize: 24, fontWeight: 800 }}>Practice Test Engine</div>
        <div style={{ color: 'var(--muted)', marginTop: 6 }}>Generate random practice sets by level, section, and question count.</div>
      </div>
      <div style={{ padding: 28, display: 'grid', gap: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(120px, 1fr))', gap: 12 }}>
          <select value={config.jlpt_level} onChange={(e) => setConfig((prev) => ({ ...prev, jlpt_level: e.target.value }))} style={{ background: 'var(--surface2)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
            <option value="N5">N5</option>
            <option value="N4">N4</option>
            <option value="N3">N3</option>
            <option value="N2">N2</option>
          </select>
          <input type="number" value={config.number_of_questions} min={3} max={20} onChange={(e) => setConfig((prev) => ({ ...prev, number_of_questions: Number(e.target.value) }))} style={{ background: 'var(--surface2)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 12, padding: 12 }} />
          <select value={config.section} onChange={(e) => setConfig((prev) => ({ ...prev, section: e.target.value }))} style={{ background: 'var(--surface2)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
            <option value="mixed">Mixed</option>
            <option value="vocabulary">Vocabulary</option>
            <option value="grammar">Grammar</option>
            <option value="listening">Listening</option>
            <option value="reading">Reading</option>
          </select>
          <button onClick={() => lmsApi.generatePracticeTest(config).then((response) => { setTest(response); setAnswers({}); setResult(null); })} style={{ padding: 12, borderRadius: 12, border: 'none', background: 'var(--accent)', color: 'white', fontWeight: 700, cursor: 'pointer' }}>Generate</button>
        </div>

        {test && (
          <>
            <div style={{ display: 'grid', gap: 14 }}>
              {test.questions.map((question) => (
                <div key={question.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: 18 }}>
                  <div style={{ marginBottom: 12 }}>{question.question}</div>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {Object.entries(question.options).map(([key, value]) => (
                      <button key={key} onClick={() => setAnswers((prev) => ({ ...prev, [question.id]: key }))} style={{ textAlign: 'left', padding: '10px 12px', borderRadius: 12, border: `1px solid ${answers[question.id] === key ? 'var(--accent)' : 'var(--border)'}`, background: answers[question.id] === key ? 'rgba(232,64,64,0.1)' : 'var(--surface2)', color: 'var(--text)', cursor: 'pointer' }}>{key}. {value}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => lmsApi.submitPracticeTest(test.attempt_id, { answers: Object.entries(answers).map(([question_id, selected_answer]) => ({ question_id: Number(question_id), selected_answer })) }).then(setResult)} style={{ padding: '14px 18px', borderRadius: 14, border: 'none', background: 'var(--accent2)', color: '#111', fontWeight: 800, cursor: 'pointer' }}>Submit Practice Test</button>
          </>
        )}

        {result && <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: 20 }}>Practice score: {result.score}% • Correct: {result.correct_answers}/{result.total_questions}</div>}
      </div>
    </AppLayout>
  );
}
