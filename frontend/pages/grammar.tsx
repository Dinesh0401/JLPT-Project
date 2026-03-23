import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { supabase } from '@/lib/supabase';
import type { GrammarRule } from '@/types';
import toast from 'react-hot-toast';

const LEVELS = ['N5', 'N4', 'N3'];

export default function GrammarPage() {
  const [rules, setRules] = useState<GrammarRule[]>([]);
  const [level, setLevel] = useState('N5');
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);

  useEffect(() => {
    const fetchGrammar = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('grammar_rules')
          .select('*')
          .eq('level', level)
          .order('id', { ascending: true })
          .limit(50);

        if (error) throw error;
        setRules(data || []);
      } catch (err) {
        toast.error('Failed to load grammar rules');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchGrammar();
  }, [level]);

  return (
    <AppLayout>
      <div style={{ padding: '20px 32px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 20, fontWeight: 800 }}>文法 · Grammar</div>
        <div style={{ display: 'flex', gap: 8 }}>
          {LEVELS.map(lv => (
            <button key={lv} onClick={() => setLevel(lv)}
              style={{ padding: '5px 14px', borderRadius: 100, fontSize: 11, fontWeight: 700, fontFamily: 'Space Mono, monospace', cursor: 'pointer', border: '1px solid', borderColor: level === lv ? 'var(--accent)' : 'var(--border)', background: level === lv ? 'var(--accent)' : 'transparent', color: level === lv ? 'white' : 'var(--muted)', transition: 'all 0.2s' }}
            >{lv}</button>
          ))}
        </div>
      </div>

      <div style={{ padding: 32, maxWidth: 800 }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 48, color: 'var(--muted)' }}>Loading...</div>
        ) : rules.map(rule => (
          <div key={rule.id}
            style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24, marginBottom: 16, cursor: 'pointer', transition: 'border-color 0.2s' }}
            onClick={() => setExpanded(expanded === rule.id ? null : rule.id)}
            onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--accent)'}
            onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.borderColor = expanded === rule.id ? 'var(--accent)' : 'var(--border)'}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 26, color: 'var(--accent)', marginBottom: 4 }}>{rule.rule}</div>
                <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)' }}>{rule.meaning}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 10, fontFamily: 'Space Mono, monospace', fontWeight: 700, padding: '3px 8px', borderRadius: 4, background: 'var(--accent)', color: 'white' }}>{rule.level}</span>
                <span style={{ color: 'var(--muted)', fontSize: 18 }}>{expanded === rule.id ? '▲' : '▼'}</span>
              </div>
            </div>

            {expanded === rule.id && (
              <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                <p style={{ fontSize: 14, color: 'var(--text)', marginBottom: 12, lineHeight: 1.7 }}>{rule.explanation_en}</p>

                {rule.explanation_tanglish && (
                  <div style={{ background: 'rgba(74,158,255,0.08)', borderLeft: '3px solid var(--accent3)', padding: '10px 14px', borderRadius: '0 8px 8px 0', fontSize: 13, color: 'var(--accent3)', fontFamily: 'Space Mono, monospace', marginBottom: 12 }}>
                    🇮🇳 Tanglish: {rule.explanation_tanglish}
                  </div>
                )}

                {rule.formation && (
                  <div style={{ background: 'rgba(232,64,64,0.06)', border: '1px solid rgba(232,64,64,0.2)', borderRadius: 8, padding: '8px 14px', fontSize: 12, color: 'var(--accent)', fontFamily: 'Space Mono, monospace', marginBottom: 12 }}>
                    📐 Formation: {rule.formation}
                  </div>
                )}

                <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: 14 }}>
                  <div style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 17 }}>{rule.example_sentence}</div>
                  {rule.example_reading && <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4, fontFamily: 'Noto Serif JP, serif' }}>{rule.example_reading}</div>}
                  {rule.example_meaning && <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>{rule.example_meaning}</div>}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </AppLayout>
  );
}
