import { useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';

import StrokeOrderSvg from '@/components/lms/StrokeOrderSvg';
import { pronunciationApi } from '@/services/api';
import type { CharacterLessonItem, CharacterModuleData } from '@/types';

function pickJapaneseVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }

  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((voice) => voice.lang.toLowerCase().startsWith('ja')) ||
    voices.find((voice) => /japanese|ja[-_]?jp/i.test(`${voice.name} ${voice.lang}`)) ||
    null
  );
}

function speakJapanese(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    toast.error('Speech playback is unavailable in this browser');
    return;
  }

  if (!text.trim()) {
    toast.error('No pronunciation text available');
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  utterance.rate = 0.85;
  utterance.pitch = 1;
  const voice = pickJapaneseVoice();
  if (voice) {
    utterance.voice = voice;
  }
  utterance.onerror = () => {
    toast.error('Pronunciation playback failed in this browser');
  };
  window.speechSynthesis.speak(utterance);
}

export default function CharacterModulePage({
  data,
  moduleName,
  onComplete,
}: {
  data: CharacterModuleData;
  moduleName: string;
  onComplete: () => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [quizMode, setQuizMode] = useState(0);
  const [typingAnswer, setTypingAnswer] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const active = data.items[activeIndex] as CharacterLessonItem | undefined;
  const glyph = active?.character || active?.kanji || '?';
  const pronunciationText = active?.character || active?.kanji || active?.reading || glyph;
  const prompt = useMemo(() => {
    if (!active) return '';
    if (quizMode === 0) return `What is the reading for ${glyph}?`;
    if (quizMode === 1) return `Type the example word for ${glyph}`;
    return `Play and repeat ${glyph}`;
  }, [active, glyph, quizMode]);

  const playNativeAudio = async (text: string) => {
    if (!text.trim()) {
      toast.error('No pronunciation text available');
      return;
    }

    try {
      const response = await pronunciationApi.getNativeAudio(text);
      const audioUrl = /^https?:\/\//i.test(response.audio_url)
        ? response.audio_url
        : `http://localhost:8000${response.audio_url.startsWith('/') ? response.audio_url : `/${response.audio_url}`}`;

      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      await audio.play();
    } catch {
      speakJapanese(text);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 380px) 1fr', gap: 24 }}>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 20 }}>
        <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--muted)', marginBottom: 12 }}>Character Grid</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10 }}>
          {data.items.map((item, index) => {
            const label = item.character || item.kanji || '?';
            return (
              <button
                key={`${label}-${index}`}
                onClick={() => setActiveIndex(index)}
                style={{ minHeight: 64, borderRadius: 14, border: `1px solid ${activeIndex === index ? 'var(--accent)' : 'var(--border)'}`, background: activeIndex === index ? 'rgba(232,64,64,0.12)' : 'var(--surface2)', color: 'var(--text)', fontSize: 28, fontFamily: "'Noto Serif JP', serif", cursor: 'pointer' }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'grid', gap: 20 }}>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 24, alignItems: 'center' }}>
            <StrokeOrderSvg glyph={glyph} />
            <div>
              <div style={{ fontFamily: "'Noto Serif JP', serif", fontSize: 68, lineHeight: 1, marginBottom: 12 }}>{glyph}</div>
              {active?.romaji && <div style={{ fontFamily: 'Space Mono, monospace', color: 'var(--accent2)', fontSize: 16, marginBottom: 8 }}>romaji: {active.romaji}</div>}
              <div style={{ color: 'var(--muted)', marginBottom: 8 }}>meaning: {active?.meaning}</div>
              {active?.onyomi && <div style={{ color: 'var(--muted)', marginBottom: 6 }}>onyomi: {active.onyomi}</div>}
              {active?.kunyomi && <div style={{ color: 'var(--muted)', marginBottom: 6 }}>kunyomi: {active.kunyomi}</div>}
              {active?.example && <div style={{ marginBottom: 8 }}>example: <strong>{active.example}</strong></div>}
              {active?.examples && (
                <div style={{ marginBottom: 12 }}>
                  {active.examples.map((example) => (
                    <div key={example.word} style={{ color: 'var(--muted)' }}>{example.word} - {example.meaning}</div>
                  ))}
                </div>
              )}
              {(active?.mnemonic || active?.memory_hint) && <div style={{ fontSize: 13, color: 'var(--text)', background: 'rgba(245,166,35,0.08)', border: '1px solid rgba(245,166,35,0.25)', borderRadius: 12, padding: 12, marginBottom: 12 }}>{active.mnemonic || active.memory_hint}</div>}
              {active?.youtube_id && (
                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--muted)', marginBottom: 8 }}>Mnemonic Video</div>
                  <iframe
                    title={`${glyph} mnemonic video`}
                    width="100%"
                    height="220"
                    src={`https://www.youtube.com/embed/${active.youtube_id}`}
                    style={{ border: 0, borderRadius: 16, background: 'var(--surface2)' }}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button onClick={() => void playNativeAudio(pronunciationText)} style={{ padding: '10px 16px', borderRadius: 12, border: 'none', background: 'var(--accent)', color: 'white', cursor: 'pointer', fontWeight: 700 }}>
                  Play Pronunciation
                </button>
                {active?.example && (
                  <button onClick={() => void playNativeAudio(active.example || glyph)} style={{ padding: '10px 16px', borderRadius: 12, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)', cursor: 'pointer' }}>
                    Play Example
                  </button>
                )}
                <button onClick={onComplete} style={{ padding: '10px 16px', borderRadius: 12, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)', cursor: 'pointer' }}>Mark {moduleName} Complete</button>
              </div>
            </div>
          </div>
        </div>

        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 24 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            {data.quiz_modes.map((mode, index) => (
              <button key={mode} onClick={() => setQuizMode(index)} style={{ padding: '8px 12px', borderRadius: 999, border: `1px solid ${quizMode === index ? 'var(--accent)' : 'var(--border)'}`, background: quizMode === index ? 'rgba(232,64,64,0.12)' : 'transparent', color: 'var(--text)', cursor: 'pointer' }}>
                {mode}
              </button>
            ))}
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 10 }}>Practice</div>
          <div style={{ color: 'var(--muted)', marginBottom: 12 }}>{prompt}</div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <input value={typingAnswer} onChange={(e) => setTypingAnswer(e.target.value)} placeholder="Type your answer here" style={{ flex: 1, minWidth: 240, background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 14px', color: 'var(--text)' }} />
            <button onClick={() => toast.success('Practice saved locally')} style={{ padding: '12px 16px', borderRadius: 12, border: 'none', background: 'var(--accent2)', color: '#111', cursor: 'pointer', fontWeight: 700 }}>Check</button>
          </div>
        </div>
      </div>
    </div>
  );
}
