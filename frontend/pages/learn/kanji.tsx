import { useEffect, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import CharacterModulePage from '@/components/lms/CharacterModulePage';
import { lmsApi } from '@/services/lms';
import type { CharacterModuleData } from '@/types';

export default function KanjiPage() {
  const [data, setData] = useState<CharacterModuleData | null>(null);
  useEffect(() => { lmsApi.getKanji().then(setData).catch(() => undefined); }, []);

  return (
    <AppLayout>
      <div style={{ padding: '24px 28px', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ fontSize: 24, fontWeight: 800 }}>Kanji Introduction</div>
        <div style={{ color: 'var(--muted)', marginTop: 6 }}>Starter JLPT N5 kanji with onyomi, kunyomi, examples, and stroke visuals.</div>
      </div>
      <div style={{ padding: 28 }}>{data && <CharacterModulePage data={data} moduleName="Kanji Introduction" onComplete={() => lmsApi.updateStudentProgress({ module_name: 'Kanji Introduction', lesson_id: 'kanji-1', status: 'completed', score: 96 })} />}</div>
    </AppLayout>
  );
}
