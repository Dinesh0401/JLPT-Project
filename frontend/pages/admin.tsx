import { useEffect, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import { lmsApi } from '@/services/lms';
import type { AdminOverview } from '@/types';

export default function AdminPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  useEffect(() => { lmsApi.getAdminOverview().then(setData).catch(() => undefined); }, []);

  return (
    <AppLayout>
      <div style={{ padding: '24px 28px', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ fontSize: 24, fontWeight: 800 }}>Teacher Admin Panel</div>
        <div style={{ color: 'var(--muted)', marginTop: 6 }}>Upload materials, review student progress, and manage academic content.</div>
      </div>
      <div style={{ padding: 28, display: 'grid', gap: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          {[
            { label: 'Course Materials', value: data?.materials_count ?? 0 },
            { label: 'Students', value: data?.students_count ?? 0 },
            { label: 'Exam Papers', value: data?.exam_papers_count ?? 0 },
          ].map((card) => (
            <div key={card.label} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: 20 }}>
              <div style={{ color: 'var(--muted)', marginBottom: 8 }}>{card.label}</div>
              <div style={{ fontSize: 30, fontWeight: 800 }}>{card.value}</div>
            </div>
          ))}
        </div>

        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 22 }}>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Recent Student Progress</div>
          <div style={{ display: 'grid', gap: 10 }}>
            {(data?.recent_progress || []).map((row) => (
              <div key={row.id} style={{ display: 'grid', gridTemplateColumns: '1fr 160px 120px', gap: 12, padding: '12px 14px', borderRadius: 14, background: 'var(--surface2)' }}>
                <div>{row.module_name}</div>
                <div style={{ color: 'var(--muted)' }}>{row.lesson_id}</div>
                <div style={{ textTransform: 'uppercase', letterSpacing: 1 }}>{row.status}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
