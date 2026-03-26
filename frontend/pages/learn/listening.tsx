'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import toast from 'react-hot-toast';

interface ListeningLesson {
  id: string;
  title: string;
  level: string;
  duration: number; // in seconds
  transcript_jp: string;
  transcript_en: string;
  audio_url?: string;
  difficulty: string;
  questions?: Array<{
    id: string;
    question: string;
    type: 'multiple_choice' | 'fill_blank' | 'true_false';
    options?: string[];
    correct_answer: string;
  }>;
}

const LISTENING_LESSONS: ListeningLesson[] = [
  {
    id: '1',
    title: '自己紹介 - Self Introduction',
    level: 'N5',
    duration: 45,
    transcript_jp: 'こんにちは。私の名前は田中です。日本から来ました。大学の学生です。',
    transcript_en: 'Hello. My name is Tanaka. I come from Japan. I am a university student.',
    difficulty: 'beginner',
    questions: [
      {
        id: '1-1',
        question: 'What is the speaker\'s name?',
        type: 'multiple_choice',
        options: ['Yamada', 'Tanaka', 'Suzuki', 'Sato'],
        correct_answer: 'Tanaka',
      },
      {
        id: '1-2',
        question: 'Where does the speaker come from?',
        type: 'multiple_choice',
        options: ['America', 'Japan', 'Korea', 'China'],
        correct_answer: 'Japan',
      },
    ],
  },
  {
    id: '2',
    title: '朝の作業 - Morning Routine',
    level: 'N5',
    duration: 60,
    transcript_jp: '朝、私は6時に起きます。シャワーを浴びます。朝食を食べます。7時に仕事に行きます。',
    transcript_en: 'In the morning, I wake up at 6. I take a shower. I eat breakfast. I go to work at 7.',
    difficulty: 'beginner',
    questions: [
      {
        id: '2-1',
        question: 'What time does the speaker wake up?',
        type: 'multiple_choice',
        options: ['5:00', '6:00', '7:00', '8:00'],
        correct_answer: '6:00',
      },
    ],
  },
  {
    id: '3',
    title: 'レストラン - At the Restaurant',
    level: 'N5',
    duration: 75,
    transcript_jp: 'すみません、メニューをください。水をください。何が美味しいですか？唐揚げをください。',
    transcript_en: 'Excuse me, please give me a menu. Water, please. What is delicious? Please give me karaage.',
    difficulty: 'beginner',
    questions: [
      {
        id: '3-1',
        question: 'What did the customer order?',
        type: 'multiple_choice',
        options: ['Sushi', 'Karaage', 'Ramen', 'Tempura'],
        correct_answer: 'Karaage',
      },
    ],
  },
];

export default function ListeningPage() {
  const [lessons, setLessons] = useState<ListeningLesson[]>(LISTENING_LESSONS);
  const [selectedLesson, setSelectedLesson] = useState<ListeningLesson | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  const playAudio = (lesson: ListeningLesson) => {
    setPlaying(true);
    // Simulate audio playback duration
    const audio = new Audio(lesson.audio_url || 'data:audio/wav;base64,');
    audio.play().catch(() => {
      // Fallback - just simulate
      setTimeout(() => setPlaying(false), lesson.duration * 1000);
    });
    audio.onended = () => setPlaying(false);
  };

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const calculateScore = () => {
    if (!selectedLesson?.questions) return 0;
    let correct = 0;
    selectedLesson.questions.forEach(q => {
      if (answers[q.id] === q.correct_answer) {
        correct++;
      }
    });
    return Math.round((correct / selectedLesson.questions.length) * 100);
  };

  const handleSubmit = () => {
    const finalScore = calculateScore();
    setScore(finalScore);
    setSubmitted(true);
    toast.success(`Score: ${finalScore}%`);
  };

  return (
    <AppLayout>
      <div style={{ padding: '20px 32px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 20, fontWeight: 800 }}>🎧 Listening Practice</div>
        <div style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'Space Mono, monospace' }}>
          {lessons.length} lessons
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 24, padding: 32 }}>
        {/* Lessons List */}
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1 }}>
            Lessons
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {lessons.map(lesson => (
              <button
                key={lesson.id}
                onClick={() => {
                  setSelectedLesson(lesson);
                  setSubmitted(false);
                  setScore(null);
                  setAnswers({});
                  setShowTranscript(false);
                }}
                style={{
                  padding: 16,
                  borderRadius: 12,
                  border: selectedLesson?.id === lesson.id ? '2px solid var(--accent)' : '1px solid var(--border)',
                  background: selectedLesson?.id === lesson.id ? 'rgba(232,64,64,0.08)' : 'var(--surface)',
                  color: 'var(--text)',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  if (selectedLesson?.id !== lesson.id) {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--accent)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedLesson?.id !== lesson.id) {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)';
                  }
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{lesson.title}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                  Level: {lesson.level} • {lesson.duration}s
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Lesson Content */}
        <div>
          {selectedLesson ? (
            <div>
              <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 24 }}>{selectedLesson.title}</h2>

              {!submitted ? (
                <>
                  {/* Audio Player */}
                  <div style={{ marginBottom: 24, padding: 16, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                    <button
                      onClick={() => playAudio(selectedLesson)}
                      disabled={playing}
                      style={{
                        padding: '12px 24px',
                        borderRadius: 8,
                        background: 'var(--accent)',
                        color: 'white',
                        border: 'none',
                        cursor: playing ? 'not-allowed' : 'pointer',
                        fontWeight: 600,
                        opacity: playing ? 0.6 : 1,
                      }}
                    >
                      {playing ? '▶ Playing...' : '▶ Play Audio'}
                    </button>
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
                      Duration: {selectedLesson.duration}s
                    </div>
                  </div>

                  {/* Questions */}
                  <div style={{ marginBottom: 24 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16, color: 'var(--muted)', textTransform: 'uppercase' }}>
                      Questions
                    </div>
                    {selectedLesson.questions?.map(q => (
                      <div key={q.id} style={{ marginBottom: 20, padding: 16, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>{q.question}</div>
                        {q.type === 'multiple_choice' && q.options && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {q.options.map(option => (
                              <label key={option} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                                <input
                                  type="radio"
                                  name={q.id}
                                  value={option}
                                  checked={answers[q.id] === option}
                                  onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                                  style={{ cursor: 'pointer' }}
                                />
                                <span>{option}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Show Transcript Button */}
                  <button
                    onClick={() => setShowTranscript(!showTranscript)}
                    style={{
                      marginBottom: 16,
                      padding: '8px 16px',
                      borderRadius: 8,
                      background: 'transparent',
                      border: '1px solid var(--accent)',
                      color: 'var(--accent)',
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {showTranscript ? '✓ Hide Transcript' : 'Show Transcript'}
                  </button>

                  {showTranscript && (
                    <div style={{ marginBottom: 24, padding: 16, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: 'var(--muted)' }}>Japanese</div>
                      <div style={{ fontSize: 14, marginBottom: 16, fontFamily: 'Noto Serif JP, serif' }}>{selectedLesson.transcript_jp}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: 'var(--muted)' }}>English</div>
                      <div style={{ fontSize: 14 }}>{selectedLesson.transcript_en}</div>
                    </div>
                  )}

                  {/* Submit Button */}
                  <button
                    onClick={handleSubmit}
                    style={{
                      padding: '12px 24px',
                      borderRadius: 8,
                      background: 'var(--accent)',
                      color: 'white',
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Submit Answers
                  </button>
                </>
              ) : (
                <>
                  {/* Results */}
                  <div style={{ padding: 24, borderRadius: 12, background: 'rgba(34,197,94,0.1)', border: '2px solid var(--success)', marginBottom: 24 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase' }}>
                      Your Score
                    </div>
                    <div style={{ fontSize: 48, fontWeight: 800, color: 'var(--success)' }}>
                      {score}%
                    </div>
                  </div>

                  {/* Answer Review */}
                  <div style={{ marginBottom: 24 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16, color: 'var(--muted)', textTransform: 'uppercase' }}>
                      Answer Review
                    </div>
                    {selectedLesson.questions?.map(q => (
                      <div key={q.id} style={{ marginBottom: 16, padding: 16, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>{q.question}</div>
                        <div style={{ fontSize: 13, marginBottom: 4 }}>
                          <span style={{ color: 'var(--muted)' }}>Your answer: </span>
                          <span style={{ color: answers[q.id] === q.correct_answer ? 'var(--success)' : 'var(--error)' }}>
                            {answers[q.id] || '(not answered)'}
                          </span>
                        </div>
                        {answers[q.id] !== q.correct_answer && (
                          <div style={{ fontSize: 13 }}>
                            <span style={{ color: 'var(--muted)' }}>Correct: </span>
                            <span style={{ color: 'var(--success)' }}>{q.correct_answer}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setScore(null);
                      setAnswers({});
                    }}
                    style={{
                      padding: '12px 24px',
                      borderRadius: 8,
                      background: 'transparent',
                      border: '1px solid var(--accent)',
                      color: 'var(--accent)',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Try Again
                  </button>
                </>
              )}
            </div>
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--muted)', padding: '48px 24px' }}>
              Select a lesson to begin
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
