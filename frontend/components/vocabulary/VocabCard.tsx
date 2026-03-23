'use client';

import { useState } from 'react';
import type { VocabularyItem } from '@/types';

interface Props {
  vocab: VocabularyItem;
  onComplete?: (id: number) => void;
  completed?: boolean;
}

export default function VocabCard({ vocab, onComplete, completed }: Props) {
  const [flipped, setFlipped] = useState(false);

  const playAudio = () => {
    if (vocab.audio_url) {
      new Audio(vocab.audio_url).play().catch(() => {});
    }
  };

  return (
    <div
      style={{
        background: 'var(--surface)',
        border: `1px solid ${completed ? 'var(--success)' : 'var(--border)'}`,
        borderRadius: 12,
        padding: 20,
        cursor: 'pointer',
        transition: 'all 0.25s',
        position: 'relative',
      }}
      onClick={() => setFlipped(!flipped)}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--accent)';
        (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)';
        (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 32px rgba(232,64,64,0.15)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor = completed ? 'var(--success)' : 'var(--border)';
        (e.currentTarget as HTMLDivElement).style.transform = 'none';
        (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
      }}
    >
      {/* Level badge */}
      <span
        style={{
          position: 'absolute', top: 12, right: 12,
          fontSize: 10, fontFamily: 'Space Mono, monospace', fontWeight: 700,
          padding: '3px 8px', borderRadius: 4,
          background: 'var(--accent)', color: 'white',
        }}
      >
        {vocab.level}
      </span>

      {/* Japanese word */}
      <span
        style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 36, color: 'var(--text)', display: 'block', marginBottom: 4 }}
      >
        {vocab.word}
      </span>

      {/* Reading */}
      <span
        style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 13, color: 'var(--muted)', marginBottom: 8, display: 'block' }}
      >
        {vocab.reading}
      </span>

      {/* English meaning */}
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>{vocab.meaning_en}</div>

      {/* Tanglish */}
      {vocab.meaning_tanglish && (
        <div
          style={{
            fontSize: 11, color: 'var(--accent3)',
            fontFamily: 'Space Mono, monospace',
            background: 'rgba(74,158,255,0.08)',
            padding: '6px 10px', borderRadius: 6, marginBottom: 12,
          }}
        >
          🇮🇳 {vocab.meaning_tanglish}
        </div>
      )}

      {/* Example (shown when flipped) */}
      {flipped && vocab.example_sentence && (
        <div
          style={{
            fontFamily: 'Noto Serif JP, serif',
            fontSize: 13, color: 'var(--muted)',
            marginBottom: 12, lineHeight: 1.8,
            borderTop: '1px solid var(--border)',
            paddingTop: 10,
          }}
        >
          <div>{vocab.example_sentence}</div>
          {vocab.example_meaning && (
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
              {vocab.example_meaning}
            </div>
          )}
        </div>
      )}

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: 8, marginTop: 4 }} onClick={(e) => e.stopPropagation()}>
        {vocab.audio_url && (
          <button
            onClick={playAudio}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              fontSize: 12, color: 'var(--muted)',
              background: 'none', border: '1px solid var(--border)',
              borderRadius: 6, padding: '5px 10px',
              cursor: 'pointer', fontFamily: 'Syne, sans-serif', transition: 'all 0.2s',
            }}
          >
            🔊 {vocab.reading}
          </button>
        )}

        {onComplete && (
          <button
            onClick={() => onComplete(vocab.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              fontSize: 12, color: completed ? 'var(--success)' : 'var(--muted)',
              background: 'none', border: `1px solid ${completed ? 'var(--success)' : 'var(--border)'}`,
              borderRadius: 6, padding: '5px 10px',
              cursor: 'pointer', fontFamily: 'Syne, sans-serif', transition: 'all 0.2s',
            }}
          >
            {completed ? '✓ Done' : '+ Complete'}
          </button>
        )}
      </div>
    </div>
  );
}
