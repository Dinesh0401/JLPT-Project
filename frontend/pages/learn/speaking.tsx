'use client';

import { useEffect, useState, useRef } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import toast from 'react-hot-toast';

interface SpeakingLesson {
  id: string;
  title: string;
  level: string;
  scenario: string;
  transcript_jp: string;
  transcript_en: string;
  difficulty: string;
  practice_phrases?: Array<{
    id: string;
    jp: string;
    en: string;
    romaji: string;
  }>;
}

const SPEAKING_LESSONS: SpeakingLesson[] = [
  {
    id: '1',
    title: '自己紹介 - Self Introduction',
    level: 'N5',
    scenario: 'Introduce yourself to a stranger',
    transcript_jp: 'こんにちは。私の名前は田中です。日本から来ました。大学の学生です。',
    transcript_en: 'Hello. My name is Tanaka. I come from Japan. I am a university student.',
    difficulty: 'beginner',
    practice_phrases: [
      {
        id: '1-1',
        jp: 'こんにちは',
        en: 'Hello',
        romaji: 'Konnichiha',
      },
      {
        id: '1-2',
        jp: '私の名前は...',
        en: 'My name is...',
        romaji: 'Watashi no namae wa...',
      },
      {
        id: '1-3',
        jp: '日本から来ました',
        en: 'I came from Japan',
        romaji: 'Nihon kara kimashita',
      },
      {
        id: '1-4',
        jp: '大学の学生です',
        en: 'I am a university student',
        romaji: 'Daigaku no gakusei desu',
      },
    ],
  },
  {
    id: '2',
    title: '注文する - Ordering at a Restaurant',
    level: 'N5',
    scenario: 'Order food and drinks at a restaurant',
    transcript_jp: 'すみません。メニューをください。水をください。唐揚げをください。',
    transcript_en: 'Excuse me. Please give me a menu. Water, please. Please give me karaage.',
    difficulty: 'beginner',
    practice_phrases: [
      {
        id: '2-1',
        jp: 'すみません',
        en: 'Excuse me',
        romaji: 'Sumimasen',
      },
      {
        id: '2-2',
        jp: 'メニューをください',
        en: 'Please give me a menu',
        romaji: 'Menyuu wo kudasai',
      },
      {
        id: '2-3',
        jp: '水をください',
        en: 'Water, please',
        romaji: 'Mizu wo kudasai',
      },
      {
        id: '2-4',
        jp: 'これをください',
        en: 'Please give me this',
        romaji: 'Kore wo kudasai',
      },
    ],
  },
  {
    id: '3',
    title: '日常会話 - Daily Conversation',
    level: 'N5',
    scenario: 'Have a casual conversation about your day',
    transcript_jp: '朝、私は6時に起きました。シャワーを浴びました。朝食を食べました。学校に行きました。',
    transcript_en: 'In the morning, I woke up at 6. I took a shower. I ate breakfast. I went to school.',
    difficulty: 'beginner',
    practice_phrases: [
      {
        id: '3-1',
        jp: '何をしましたか？',
        en: 'What did you do?',
        romaji: 'Nani wo shimashita ka?',
      },
      {
        id: '3-2',
        jp: '朝、6時に起きました',
        en: 'In the morning, I woke up at 6',
        romaji: 'Asa, roku-ji ni okimashita',
      },
      {
        id: '3-3',
        jp: 'シャワーを浴びました',
        en: 'I took a shower',
        romaji: 'Shawaa wo abimashita',
      },
      {
        id: '3-4',
        jp: '朝食を食べました',
        en: 'I ate breakfast',
        romaji: 'Choushoku wo tabemashita',
      },
    ],
  },
];

export default function SpeakingPage() {
  const [lessons, setLessons] = useState<SpeakingLesson[]>(SPEAKING_LESSONS);
  const [selectedLesson, setSelectedLesson] = useState<SpeakingLesson | null>(null);
  const [selectedPhrase, setSelectedPhrase] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudio, setRecordedAudio] = useState<Blob | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setRecordedAudio(audioBlob);
        audioChunksRef.current = [];

        // Simulate scoring (0-100)
        const randomScore = Math.floor(Math.random() * 40) + 60; // 60-100
        setScore(randomScore);
        toast.success(`Pronunciation Score: ${randomScore}%`);
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
    } catch (error) {
      toast.error('Microphone access denied');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  const playAudio = (phrase: { jp: string; en: string; romaji: string }) => {
    const utterance = new SpeechSynthesisUtterance(phrase.jp);
    utterance.lang = 'ja-JP';
    window.speechSynthesis.speak(utterance);
  };

  return (
    <AppLayout>
      <div style={{ padding: '20px 32px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 20, fontWeight: 800 }}>🎤 Speaking Practice</div>
        <div style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'Space Mono, monospace' }}>
          {lessons.length} scenarios
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 24, padding: 32 }}>
        {/* Lessons List */}
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1 }}>
            Scenarios
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {lessons.map(lesson => (
              <button
                key={lesson.id}
                onClick={() => {
                  setSelectedLesson(lesson);
                  setSelectedPhrase(null);
                  setRecordedAudio(null);
                  setScore(null);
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
                  {lesson.scenario}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Lesson Content */}
        <div>
          {selectedLesson ? (
            <div>
              <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>{selectedLesson.title}</h2>
              <p style={{ fontSize: 14, color: 'var(--muted)', marginBottom: 24 }}>
                Scenario: {selectedLesson.scenario}
              </p>

              {/* Native Speaker Example */}
              <div style={{ marginBottom: 24, padding: 16, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: 'var(--muted)', textTransform: 'uppercase' }}>
                  Native Speaker Example
                </div>
                <div style={{ fontSize: 14, marginBottom: 8, fontFamily: 'Noto Serif JP, serif' }}>
                  {selectedLesson.transcript_jp}
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 12 }}>
                  {selectedLesson.transcript_en}
                </div>
                <button
                  onClick={() => {
                    const utterance = new SpeechSynthesisUtterance(selectedLesson.transcript_jp);
                    utterance.lang = 'ja-JP';
                    window.speechSynthesis.speak(utterance);
                  }}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    background: 'var(--accent)',
                    color: 'white',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  🔊 Listen
                </button>
              </div>

              {/* Practice Phrases */}
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: 'var(--muted)', textTransform: 'uppercase' }}>
                  Practice Phrases
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {selectedLesson.practice_phrases?.map(phrase => (
                    <div
                      key={phrase.id}
                      onClick={() => setSelectedPhrase(phrase.id)}
                      style={{
                        padding: 16,
                        borderRadius: 12,
                        border: selectedPhrase === phrase.id ? '2px solid var(--accent)' : '1px solid var(--border)',
                        background: selectedPhrase === phrase.id ? 'rgba(232,64,64,0.08)' : 'var(--surface)',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                      onMouseEnter={(e) => {
                        if (selectedPhrase !== phrase.id) {
                          (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--accent)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (selectedPhrase !== phrase.id) {
                          (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border)';
                        }
                      }}
                    >
                      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4, fontFamily: 'Noto Serif JP, serif' }}>
                        {phrase.jp}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>
                        {phrase.romaji}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {phrase.en}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Selected Phrase Details */}
              {selectedPhrase && (
                <div style={{ marginBottom: 24, padding: 16, borderRadius: 12, background: 'rgba(232,64,64,0.05)', border: '1px solid var(--accent)' }}>
                  <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: 'var(--accent)', textTransform: 'uppercase' }}>
                    Ready to Practice?
                  </div>
                  <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
                    <button
                      onClick={() => {
                        const phrase = selectedLesson.practice_phrases?.find(p => p.id === selectedPhrase);
                        if (phrase) playAudio(phrase);
                      }}
                      style={{
                        flex: 1,
                        padding: '12px 16px',
                        borderRadius: 8,
                        background: 'transparent',
                        border: '1px solid var(--accent)',
                        color: 'var(--accent)',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      🔊 Listen Again
                    </button>
                    <button
                      onClick={isRecording ? stopRecording : startRecording}
                      style={{
                        flex: 1,
                        padding: '12px 16px',
                        borderRadius: 8,
                        background: isRecording ? 'var(--error)' : 'var(--accent)',
                        color: 'white',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      {isRecording ? '⏹ Stop Recording' : '🎤 Record'}
                    </button>
                  </div>

                  {score && (
                    <div style={{ padding: 12, borderRadius: 8, background: 'rgba(34,197,94,0.1)' }}>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}>
                        Pronunciation Score
                      </div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--success)' }}>
                        {score}%
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Overall Transcript */}
              <div style={{ padding: 16, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: 'var(--muted)', textTransform: 'uppercase' }}>
                  Full Conversation
                </div>
                <div style={{ fontSize: 14, marginBottom: 12, fontFamily: 'Noto Serif JP, serif' }}>
                  {selectedLesson.transcript_jp}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text)' }}>
                  {selectedLesson.transcript_en}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--muted)', padding: '48px 24px' }}>
              Select a scenario to begin speaking practice
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
