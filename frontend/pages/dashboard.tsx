import { useEffect } from 'react';
import { useRouter } from 'next/router';
import AppLayout from '@/components/layout/AppLayout';
import { useAuthStore } from '@/hooks/useAuthStore';

export default function DashboardPage() {
  const { user, isAuthenticated, loading } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    // Redirect to login if not authenticated
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>日本語</div>
          <div style={{ color: 'var(--muted)' }}>Loading...</div>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'おはようございます！Good Morning' : hour < 18 ? 'こんにちは！Good Afternoon' : 'こんばんは！Good Evening';

  return (
    <AppLayout>
      {/* Topbar */}
      <div style={{ padding: '20px 32px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 20, fontWeight: 800 }}>{greeting} 👋</div>
        <div style={{ fontSize: 13, color: 'var(--muted)', fontFamily: 'Space Mono, monospace' }}>
          Level: <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{user?.jlpt_level}</span>
        </div>
      </div>

      <div style={{ padding: 32 }}>
        {/* Welcome Card */}
        <div style={{ background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)', borderRadius: 16, padding: 40, marginBottom: 32, textAlign: 'center' }}>
          <div style={{ fontSize: 48, fontFamily: 'Noto Serif JP, serif', marginBottom: 16 }}>日本語</div>
          <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 8 }}>Welcome, {user.name}!</h1>
          <p style={{ fontSize: 16, opacity: 0.9 }}>Your Japanese learning journey starts here 🎌</p>
        </div>

        {/* User Info */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 32, marginBottom: 24 }}>
          <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
            <span>👤</span> Your Profile
          </h2>
          <div style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--muted)', fontSize: 14 }}>Name:</span>
              <span style={{ fontSize: 14, fontWeight: 600 }}>{user.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--muted)', fontSize: 14 }}>Email:</span>
              <span style={{ fontSize: 14, fontWeight: 600 }}>{user.email}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0' }}>
              <span style={{ color: 'var(--muted)', fontSize: 14 }}>JLPT Level:</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--accent)', fontFamily: 'Space Mono, monospace' }}>{user.jlpt_level}</span>
            </div>
          </div>
        </div>

        {/* Quick nav */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16 }}>
          {[
            { href: '/vocabulary', icon: '漢', title: 'Vocabulary', desc: 'Study JLPT words', color: 'var(--accent)' },
            { href: '/grammar', icon: '文', title: 'Grammar', desc: 'Learn grammar rules', color: 'var(--accent2)' },
            { href: '/exam', icon: '📝', title: 'JLPT Exam', desc: 'Practice test mode', color: 'var(--accent3)' },
            { href: '/pronunciation', icon: '🔊', title: 'Pronunciation', desc: 'Perfect your accent', color: '#2ecc71' },
          ].map(c => (
            <button key={c.href} onClick={() => router.push(c.href)}
              style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '24px 20px', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = c.color; (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLButtonElement).style.transform = 'none'; }}
            >
              <div style={{ fontSize: 28, marginBottom: 12 }}>{c.icon}</div>
              <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>{c.title}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>{c.desc}</div>
            </button>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
