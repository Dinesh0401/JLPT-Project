import { useEffect, useState, useRef } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { examApi } from '@/services/api';
import type { JLPTQuestion, ExamAnswer, JLPTLevel } from '@/types';
import toast from 'react-hot-toast';

const LEVELS: JLPTLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];
const OPTS = ['A', 'B', 'C', 'D'] as const;

export default function ExamPage() {
  const [level, setLevel] = useState<JLPTLevel>('N4');
  const [questions, setQuestions] = useState<JLPTQuestion[]>([]);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [answers, setAnswers] = useState<ExamAnswer[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState(600);
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isAiMode, setIsAiMode] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadQuestions = async (lv: JLPTLevel, aiMode = false) => {
    try {
      setLoading(true);
      setIsAiMode(aiMode);
      let data: JLPTQuestion[] = [];

      if (aiMode) {
        toast.loading('Sensei is thinking of questions...', { id: 'ai-gen' });
        // Generate 5 AI questions for a quick dynamic exam
        const promises = Array.from({ length: 5 }).map((_, i) => 
          examApi.generateAiQuestion(lv, i % 2 === 0 ? 'vocabulary' : 'grammar')
        );
        data = await Promise.all(promises);
        toast.success('AI questions ready!', { id: 'ai-gen' });
      } else {
        data = await examApi.getQuestions(lv, 10);
      }

      setQuestions(data || []);
      setCurrent(0);
      setSelected(null);
      setAnswers([]);
      setSubmitted(false);
      setResult(null);
      setTimeLeft(aiMode ? 300 : 600);
      setStarted(true);
    } catch (err) {
      toast.error('Failed to load questions', { id: 'ai-gen' });
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (started && !submitted) {
      timerRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) { clearInterval(timerRef.current!); handleFinish(); return 0; }
          return t - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [started, submitted]);

  const handleFinish = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSubmitted(true);

    // Calculate result locally
    const correct = answers.filter((ans, idx) => {
      const question = questions.find(q => q.id === ans.question_id);
      return question && question.correct_answer === ans.selected_answer;
    }).length;

    const score = (correct / questions.length) * 100;

    setResult({
      score: score.toFixed(2),
      correct_answers: correct,
      total_questions: questions.length,
      time_taken_seconds: 600 - timeLeft
    });

    toast.success(`Exam completed! Score: ${score.toFixed(0)}%`);
  };

  const submitAnswer = () => {
    if (!selected) return;
    const newAnswers = [...answers, { question_id: questions[current].id, selected_answer: selected }];
    setAnswers(newAnswers);
    if (current + 1 >= questions.length) { setAnswers(newAnswers); setTimeout(() => handleFinish(), 300); }
    else { setCurrent(c => c + 1); setSelected(null); }
  };

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const ss = String(timeLeft % 60).padStart(2, '0');

  return (
    <AppLayout>
      <div style={{ padding: '20px 32px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 20, fontWeight: 800 }}>JLPT 試験 · Practice Exam</div>
        <div style={{ display: 'flex', gap: 8 }}>
          {LEVELS.map(lv => (
            <button key={lv} onClick={() => { setLevel(lv); setStarted(false); setQuestions([]); }}
              style={{ padding: '5px 14px', borderRadius: 100, fontSize: 11, fontWeight: 700, fontFamily: 'Space Mono, monospace', cursor: 'pointer', border: '1px solid', borderColor: level === lv ? 'var(--accent)' : 'var(--border)', background: level === lv ? 'var(--accent)' : 'transparent', color: level === lv ? 'white' : 'var(--muted)', transition: 'all 0.2s' }}
            >{lv}</button>
          ))}
        </div>
      </div>

      <div style={{ padding: 32 }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>

          {/* Start screen */}
          {!started && !result && (
            <div style={{ textAlign: 'center', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 48 }}>
              <div style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 56, marginBottom: 8 }}>試験</div>
              <div style={{ fontSize: 16, color: 'var(--muted)', marginBottom: 8 }}>JLPT {level} Practice Exam</div>
              <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 32, fontFamily: 'Space Mono, monospace' }}>Select your exam mode below</div>
              
              <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
                <button onClick={() => loadQuestions(level)} disabled={loading}
                  style={{ padding: '14px 28px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface2)', color: 'var(--text)', fontSize: 15, fontWeight: 700, fontFamily: 'Syne, sans-serif', cursor: 'pointer' }}>
                  📚 Standard (10 questions)
                </button>
                <button onClick={() => loadQuestions(level, true)} disabled={loading}
                  style={{ padding: '14px 28px', borderRadius: 10, border: 'none', background: 'var(--accent)', color: 'white', fontSize: 15, fontWeight: 700, fontFamily: 'Syne, sans-serif', cursor: 'pointer', boxShadow: '0 4px 20px rgba(232,64,64,0.3)' }}>
                  ✨ AI Dynamic Exam
                </button>
              </div>
            </div>
          )}

          {/* Exam */}
          {started && !submitted && questions.length > 0 && (
            <>
              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 24px', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'Space Mono, monospace', marginBottom: 8 }}>QUESTION {current + 1} / {questions.length}</div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {questions.map((_, i) => (
                      <div key={i} style={{ width: 10, height: 10, borderRadius: '50%', background: i < current ? '#2ecc71' : i === current ? 'var(--accent)' : 'var(--border)' }} />
                    ))}
                  </div>
                </div>
                <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 28, fontWeight: 700, color: timeLeft < 60 ? 'var(--accent)' : 'var(--accent2)' }}>{mm}:{ss}</div>
              </div>

              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 32, marginBottom: 16 }}>
                <div style={{ fontSize: 11, fontFamily: 'Space Mono, monospace', color: 'var(--muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 2 }}>JLPT {level} · {questions[current].type}</div>
                <div style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 22, lineHeight: 1.8, marginBottom: 24, whiteSpace: 'pre-line' }}>{questions[current].question}</div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {OPTS.map(opt => {
                    const val = (questions[current] as any)[`option_${opt.toLowerCase()}`];
                    return (
                      <button key={opt} onClick={() => setSelected(opt)}
                        style={{
                          padding: '14px 18px', borderRadius: 10, border: '1px solid',
                          borderColor: selected === opt ? 'var(--accent)' : 'var(--border)',
                          background: selected === opt ? 'rgba(232,64,64,0.12)' : 'var(--surface2)',
                          color: selected === opt ? 'var(--accent)' : 'var(--text)',
                          fontSize: 15, cursor: 'pointer', fontFamily: 'Noto Serif JP, serif',
                          textAlign: 'left', transition: 'all 0.2s',
                        }}>
                        <span style={{ fontSize: 10, fontFamily: 'Space Mono, monospace', fontWeight: 700, color: 'var(--muted)', marginRight: 8 }}>{opt}.</span>
                        {val}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                <button onClick={() => { setCurrent(c => c + 1); setSelected(null); }} disabled={current + 1 >= questions.length}
                  style={{ padding: '10px 20px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--muted)', fontFamily: 'Syne, sans-serif', cursor: 'pointer' }}>Skip →</button>
                <button onClick={submitAnswer} disabled={!selected}
                  style={{ padding: '10px 24px', borderRadius: 8, border: 'none', background: selected ? 'var(--accent)' : 'var(--border)', color: 'white', fontWeight: 700, fontFamily: 'Syne, sans-serif', cursor: selected ? 'pointer' : 'not-allowed' }}>
                  {current + 1 >= questions.length ? 'Finish Exam' : 'Next Question'}
                </button>
              </div>
            </>
          )}

          {/* Results */}
          {result && (
            <div style={{ textAlign: 'center', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '48px 32px' }}>
              <div style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 52, marginBottom: 8 }}>試験完了</div>
              <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 28 }}>Exam Complete!</div>
              <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 80, fontWeight: 700, lineHeight: 1, color: result.score >= 70 ? '#2ecc71' : 'var(--accent)', marginBottom: 8 }}>{result.score}%</div>
              <div style={{ fontSize: 16, color: 'var(--muted)', marginBottom: 12 }}>{result.correct_answers} / {result.total_questions} correct</div>
              <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 32, color: result.score >= 80 ? '#2ecc71' : result.score >= 60 ? 'var(--accent2)' : 'var(--accent)' }}>
                {result.score >= 80 ? '優秀！Excellent! 🎉' : result.score >= 60 ? '良い！Good work! 👍' : '頑張って！Keep going! 💪'}
              </div>

              <div style={{ marginBottom: 32, textAlign: 'left' }}>
                {result.answers_detail.map((a: any, i: number) => (
                  <div key={i} style={{ padding: '10px 14px', marginBottom: 8, borderRadius: 8, background: a.is_correct ? 'rgba(46,204,113,0.08)' : 'rgba(232,64,64,0.08)', border: `1px solid ${a.is_correct ? '#2ecc71' : 'var(--accent)'}33` }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: a.is_correct ? '#2ecc71' : 'var(--accent)' }}>{a.is_correct ? '✓' : '✗'} Q{i + 1}: {a.is_correct ? 'Correct' : `Wrong — Correct: ${a.correct}`}</div>
                    {!a.is_correct && a.explanation && <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{a.explanation}</div>}
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                <button onClick={() => loadQuestions(level)} style={{ padding: '12px 28px', borderRadius: 9, border: 'none', background: 'var(--accent)', color: 'white', fontWeight: 700, fontFamily: 'Syne, sans-serif', cursor: 'pointer' }}>Retry Exam</button>
                <button onClick={() => { setStarted(false); setResult(null); }} style={{ padding: '12px 28px', borderRadius: 9, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)', fontFamily: 'Syne, sans-serif', cursor: 'pointer' }}>Change Level</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
