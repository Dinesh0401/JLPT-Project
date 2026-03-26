import { useEffect, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import CharacterModulePage from '@/components/lms/CharacterModulePage';
import { hiraganaMnemonicData } from '@/data/hiraganaMnemonicData';
import { lmsApi } from '@/services/lms';
import type { CharacterModuleData } from '@/types';

export default function HiraganaPage() {
  const [data, setData] = useState<CharacterModuleData>(hiraganaMnemonicData);
  useEffect(() => { lmsApi.getHiragana().then(setData).catch(() => setData(hiraganaMnemonicData)); }, []);

  return (
    <AppLayout>
      <div style={{ padding: '24px 28px', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ fontSize: 24, fontWeight: 800 }}>Hiragana Learning Module</div>
        <div style={{ color: 'var(--muted)', marginTop: 6 }}>Grid study, animated stroke preview, story mnemonics, and video-guided memory hooks.</div>
      </div>
      <div style={{ padding: 28 }}>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 18, marginBottom: 20 }}>
          <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--muted)', marginBottom: 8 }}>Mnemonic Style</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>Visual memory first, stroke order second, pronunciation third.</div>
          <div style={{ color: 'var(--muted)' }}>
            The Hiragana cards now use story-style memory hooks inspired by mnemonic teaching videos. Click a character to see its memory cue and the embedded video reference.
          </div>
        </div>
        <CharacterModulePage data={data} moduleName="Hiragana" onComplete={() => lmsApi.updateStudentProgress({ module_name: 'Hiragana', lesson_id: 'hiragana-grid', status: 'completed', score: 100 }).catch(() => undefined)} />
      </div>
    </AppLayout>
  );
}
