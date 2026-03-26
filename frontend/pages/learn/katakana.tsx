import { useEffect, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import CharacterModulePage from '@/components/lms/CharacterModulePage';
import { lmsApi } from '@/services/lms';
import type { CharacterModuleData } from '@/types';

export default function KatakanaPage() {
  const [data, setData] = useState<CharacterModuleData | null>(null);
  useEffect(() => { lmsApi.getKatakana().then(setData).catch(() => undefined); }, []);

  return (
    <AppLayout>
      <div style={{ padding: '24px 28px', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ fontSize: 24, fontWeight: 800 }}>Katakana Learning Module</div>
        <div style={{ color: 'var(--muted)', marginTop: 6 }}>Loan-word examples, audio pronunciation, and multiple quiz modes.</div>
      </div>
      <div style={{ padding: 28 }}>{data && <CharacterModulePage data={data} moduleName="Katakana" onComplete={() => lmsApi.updateStudentProgress({ module_name: 'Katakana', lesson_id: 'katakana-grid', status: 'completed', score: 100 })} />}</div>
    </AppLayout>
  );
}
