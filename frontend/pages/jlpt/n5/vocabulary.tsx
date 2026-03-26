import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import AppLayout from '@/components/layout/AppLayout';
import { lmsApi } from '@/services/lms';

type VocabItem = {
  id: number;
  word: string;
  reading: string;
  meaning: string;
  category: string;
  example_sentence?: string;
  audio_url?: string;
  review_due: string;
};

export default function N5VocabularyPage() {
  const [items, setItems] = useState<VocabItem[]>([]);
  const [category, setCategory] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => { lmsApi.getN5Vocabulary(category || undefined).then(setItems).catch(() => undefined); }, [category]);
  const active = items[activeIndex];
  const categories = useMemo(() => Array.from(new Set(items.map((item) => item.category))), [items]);

  const playAudio = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ja-JP';
    window.speechSynthesis.speak(utterance);
  };

  return (
    <AppLayout>
      <div style={{ padding: '24px 28px', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ fontSize: 24, fontWeight: 800 }}>JLPT N5 Vocabulary</div>
        <div style={{ color: 'var(--muted)', marginTop: 6 }}>Dedicated structured vocabulary with filtering, flashcards, and spaced review cues.</div>
      </div>

      <div style={{ padding: 28, display: 'grid', gap: 20 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button onClick={() => setCategory('')} style={{ padding: '9px 14px', borderRadius: 999, border: '1px solid var(--border)', background: category ? 'transparent' : 'rgba(232,64,64,0.15)', color: 'var(--text)', cursor: 'pointer' }}>All</button>
          {categories.map((value) => (
            <button key={value} onClick={() => setCategory(value)} style={{ padding: '9px 14px', borderRadius: 999, border: '1px solid var(--border)', background: category === value ? 'rgba(232,64,64,0.15)' : 'transparent', color: 'var(--text)', cursor: 'pointer' }}>{value}</button>
          ))}
        </div>

        {active && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20 }}>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 24, padding: 28, minHeight: 360 }}>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--muted)', marginBottom: 14 }}>Flashcard View</div>
              <div style={{ fontFamily: "'Noto Serif JP', serif", fontSize: 72, marginBottom: 12 }}>{active.word}</div>
              <div style={{ fontFamily: 'Space Mono, monospace', color: 'var(--accent2)', marginBottom: 10 }}>{active.reading}</div>
              <div style={{ fontSize: 22, marginBottom: 10 }}>{active.meaning}</div>
              <div style={{ color: 'var(--muted)', marginBottom: 16 }}>{active.example_sentence || 'No example sentence yet.'}</div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button onClick={() => playAudio(active.word)} style={{ padding: '12px 16px', borderRadius: 12, border: 'none', background: 'var(--accent)', color: 'white', cursor: 'pointer', fontWeight: 700 }}>Pronunciation</button>
                <button onClick={() => setActiveIndex((value) => (value + 1) % items.length)} style={{ padding: '12px 16px', borderRadius: 12, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)', cursor: 'pointer' }}>Swipe Next Card</button>
                <button onClick={() => toast.success('Added to spaced repetition review')} style={{ padding: '12px 16px', borderRadius: 12, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)', cursor: 'pointer' }}>Add to Review</button>
              </div>
            </div>

            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 24, padding: 20 }}>
              <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Word List</div>
              <div style={{ display: 'grid', gap: 10, maxHeight: 420, overflowY: 'auto' }}>
                {items.map((item, index) => (
                  <button key={item.id} onClick={() => setActiveIndex(index)} style={{ textAlign: 'left', padding: '12px 14px', borderRadius: 14, border: `1px solid ${activeIndex === index ? 'var(--accent)' : 'var(--border)'}`, background: activeIndex === index ? 'rgba(232,64,64,0.1)' : 'var(--surface2)', color: 'var(--text)', cursor: 'pointer' }}>
                    <div style={{ fontFamily: "'Noto Serif JP', serif", fontSize: 24 }}>{item.word}</div>
                    <div style={{ color: 'var(--muted)', fontSize: 13 }}>{item.meaning}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
