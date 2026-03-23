import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import VocabCard from '@/components/vocabulary/VocabCard';
import { supabase } from '@/lib/supabase';
import type { VocabularyItem } from '@/types';
import toast from 'react-hot-toast';

const LEVELS = ['N5', 'N4', 'N3', 'N2'];

export default function VocabularyPage() {
  const [items, setItems] = useState<VocabularyItem[]>([]);
  const [level, setLevel] = useState('N5');
  const [search, setSearch] = useState('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [completed, setCompleted] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchVocab = async () => {
      setLoading(true);
      try {
        let query = supabase
          .from('vocabulary')
          .select('*', { count: 'exact' })
          .eq('level', level)
          .order('id', { ascending: true })
          .range((page - 1) * 12, page * 12 - 1);

        if (search) {
          query = query.or(`word.ilike.%${search}%,meaning_en.ilike.%${search}%`);
        }

        const { data, error, count } = await query;

        if (error) throw error;
        setItems(data || []);
        setTotal(count || 0);
      } catch (err) {
        toast.error('Failed to load vocabulary');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchVocab();
  }, [level, search, page]);

  const markComplete = async (id: number) => {
    setCompleted(prev => new Set([...prev, id]));
    toast.success('✓ Marked as learned!');
    // TODO: Save to user progress in Supabase
  };

  return (
    <AppLayout>
      <div style={{ padding: '20px 32px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 20, fontWeight: 800 }}>語彙 · Vocabulary</div>
        <div style={{ display: 'flex', gap: 8 }}>
          {LEVELS.map(lv => (
            <button key={lv} onClick={() => { setLevel(lv); setPage(1); }}
              style={{ padding: '5px 14px', borderRadius: 100, fontSize: 11, fontWeight: 700, fontFamily: 'Space Mono, monospace', cursor: 'pointer', border: '1px solid', borderColor: level === lv ? 'var(--accent)' : 'var(--border)', background: level === lv ? 'var(--accent)' : 'transparent', color: level === lv ? 'white' : 'var(--muted)', transition: 'all 0.2s' }}
            >{lv}</button>
          ))}
        </div>
      </div>

      <div style={{ padding: 32 }}>
        <input
          value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="🔍 Search words, meanings..."
          style={{ width: '100%', maxWidth: 400, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 9, padding: '11px 16px', color: 'var(--text)', fontFamily: 'Syne, sans-serif', fontSize: 14, outline: 'none', marginBottom: 24 }}
        />

        <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 16, fontFamily: 'Space Mono, monospace' }}>
          {total} words · {completed.size} completed
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 48, color: 'var(--muted)' }}>Loading...</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
            {items.map(v => (
              <VocabCard key={v.id} vocab={v} onComplete={markComplete} completed={completed.has(v.id)} />
            ))}
          </div>
        )}

        {total > 12 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)', cursor: 'pointer', fontFamily: 'Syne, sans-serif' }}>← Prev</button>
            <span style={{ padding: '8px 16px', fontFamily: 'Space Mono, monospace', fontSize: 13, color: 'var(--muted)' }}>Page {page}</span>
            <button onClick={() => setPage(p => p + 1)} disabled={page * 12 >= total}
              style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)', cursor: 'pointer', fontFamily: 'Syne, sans-serif' }}>Next →</button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
