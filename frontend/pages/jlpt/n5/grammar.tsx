import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import AppLayout from '@/components/layout/AppLayout';
import { lmsApi } from '@/services/lms';
import type { GrammarLesson } from '@/types';

export default function N5GrammarPage() {
  const [lessons, setLessons] = useState<GrammarLesson[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => { lmsApi.getN5Grammar().then(setLessons).catch(() => undefined); }, []);
  const lesson = lessons[activeIndex];

  return (
    <AppLayout>
      <div style={{ padding: '24px 28px', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ fontSize: 24, fontWeight: 800 }}>JLPT N5 Grammar Structure</div>
        <div style={{ color: 'var(--muted)', marginTop: 6 }}>Ordered lessons with explanations, examples, interactive exercises, and mini quiz prompts.</div>
      </div>
      <div style={{ padding: 28, display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20 }}>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 18, display: 'grid', gap: 12 }}>
          {lessons.map((item, index) => (
            <button key={item.id} onClick={() => setActiveIndex(index)} style={{ textAlign: 'left', padding: '14px 16px', borderRadius: 14, border: `1px solid ${activeIndex === index ? 'var(--accent)' : 'var(--border)'}`, background: activeIndex === index ? 'rgba(232,64,64,0.1)' : 'var(--surface2)', color: 'var(--text)', cursor: 'pointer' }}>
              <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--muted)' }}>Lesson {item.lesson_number}</div>
              <div style={{ fontFamily: "'Noto Serif JP', serif", fontSize: 24 }}>{item.pattern}</div>
            </button>
          ))}
        </div>

        {lesson && (
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 24 }}>
            <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--muted)', marginBottom: 12 }}>Lesson {lesson.lesson_number}</div>
            <div style={{ fontFamily: "'Noto Serif JP', serif", fontSize: 40, marginBottom: 8 }}>{lesson.pattern}</div>
            <div style={{ fontSize: 22, color: 'var(--accent2)', marginBottom: 10 }}>{lesson.meaning}</div>
            <div style={{ color: 'var(--muted)', marginBottom: 14 }}>{lesson.explanation}</div>
            <div style={{ background: 'var(--surface2)', borderRadius: 14, padding: 14, marginBottom: 18 }}>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--muted)', marginBottom: 8 }}>Example</div>
              <div style={{ fontFamily: "'Noto Serif JP', serif", fontSize: 28 }}>{lesson.example}</div>
            </div>

            <div style={{ display: 'grid', gap: 12, marginBottom: 18 }}>
              {lesson.exercises.map((exercise) => (
                <div key={exercise.prompt} style={{ border: '1px solid var(--border)', borderRadius: 14, padding: 14 }}>
                  <div style={{ marginBottom: 10 }}>{exercise.prompt}</div>
                  <button onClick={() => toast.success(`Answer: ${exercise.answer}`)} style={{ padding: '10px 14px', borderRadius: 10, border: 'none', background: 'var(--accent)', color: 'white', cursor: 'pointer' }}>Show Answer</button>
                </div>
              ))}
            </div>

            <button onClick={() => toast.success('Mini quiz completed')} style={{ padding: '12px 18px', borderRadius: 12, border: 'none', background: 'var(--accent2)', color: '#111', cursor: 'pointer', fontWeight: 700 }}>Finish Mini Quiz</button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
