import { useEffect, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import { lmsApi } from '@/services/lms';
import type { CharacterLessonItem } from '@/types';

export default function VisualMemoryPage() {
  const [items, setItems] = useState<CharacterLessonItem[]>([]);
  useEffect(() => { lmsApi.getVisualMemory().then((response) => setItems(response.items)).catch(() => undefined); }, []);

  return (
    <AppLayout>
      <div style={{ padding: '24px 28px', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ fontSize: 24, fontWeight: 800 }}>Visual Memory System</div>
        <div style={{ color: 'var(--muted)', marginTop: 6 }}>Character mnemonics, imagery, and optional embedded video support.</div>
      </div>

      <div style={{ padding: 28, display: 'grid', gap: 18 }}>
        {items.map((item) => (
          <div key={`${item.character}-${item.title}`} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 22, padding: 20, display: 'grid', gridTemplateColumns: '220px 1fr', gap: 20 }}>
            <div style={{ borderRadius: 18, overflow: 'hidden', minHeight: 180, background: 'var(--surface2)' }}>
              {item.image && <img src={item.image} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
            </div>
            <div>
              <div style={{ fontFamily: "'Noto Serif JP', serif", fontSize: 52, marginBottom: 8 }}>{item.character}</div>
              <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>{item.title}</div>
              <div style={{ color: 'var(--muted)', marginBottom: 10 }}>{item.memory_hint}</div>
              <div style={{ background: 'rgba(74,158,255,0.08)', borderRadius: 12, border: '1px solid rgba(74,158,255,0.18)', padding: 12, marginBottom: 12 }}>{item.animation_caption}</div>
              {item.youtube_id && <iframe title={item.title} width="100%" height="220" src={`https://www.youtube.com/embed/${item.youtube_id}`} style={{ border: 0, borderRadius: 16 }} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />}
            </div>
          </div>
        ))}
      </div>
    </AppLayout>
  );
}
