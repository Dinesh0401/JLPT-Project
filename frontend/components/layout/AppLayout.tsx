'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';

import { useAuthStore } from '@/hooks/useAuthStore';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: '◫' },
  { href: '/learning-path', label: 'Learning Path', icon: '🗺' },
  { href: '/learn/hiragana', label: 'Hiragana', icon: 'あ' },
  { href: '/learn/katakana', label: 'Katakana', icon: 'ア' },
  { href: '/learn/kanji', label: 'Kanji', icon: '日' },
  { href: '/vocabulary', label: 'Vocabulary', icon: '語' },
  { href: '/jlpt/n5/grammar', label: 'N5 Grammar', icon: '文' },
  { href: '/exam/previous-papers', label: 'Previous Papers', icon: '📝' },
  { href: '/practice-tests', label: 'Practice Tests', icon: '⏱' },
  { href: '/conversation', label: 'Conversation', icon: '🎙' },
  { href: '/pronunciation', label: 'Pronunciation', icon: '🔊' },
  { href: '/admin', label: 'Admin', icon: '🛠' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = router.pathname;
  const { user, isAuthenticated, loading, hydrate, logout } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  if (loading || (!isAuthenticated && pathname !== '/login')) return null;

  return (
    <div className="flex min-h-screen" style={{ position: 'relative', zIndex: 1 }}>
      <button
        onClick={() => setMobileOpen((value) => !value)}
        style={{ position: 'fixed', top: 16, left: 16, zIndex: 120, display: 'none', background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 12, padding: '10px 12px' }}
        className="mobile-nav-toggle"
      >
        ☰
      </button>

      <aside
        style={{
          width: 240,
          background: 'var(--surface)',
          borderRight: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          position: 'fixed',
          top: 0,
          left: mobileOpen ? 0 : 0,
          bottom: 0,
          zIndex: 100,
          overflowY: 'auto',
        }}
        className={mobileOpen ? 'mobile-open' : 'mobile-closed'}
      >
        <div style={{ padding: '24px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 28, color: 'var(--accent)', lineHeight: 1 }}>日本語</div>
          <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 8, color: 'var(--muted)', letterSpacing: 3, textTransform: 'uppercase', marginTop: 4 }}>
            Student LMS
          </div>
        </div>

        <nav style={{ flex: 1, padding: '16px 0' }}>
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 20px',
                  borderLeft: `3px solid ${active ? 'var(--accent)' : 'transparent'}`,
                  background: active ? 'rgba(232,64,64,0.07)' : 'transparent',
                  color: active ? 'var(--text)' : 'var(--muted)',
                  fontSize: 13,
                  fontWeight: 600,
                  textDecoration: 'none',
                  transition: 'all 0.2s',
                }}
              >
                <span style={{ fontSize: 16, width: 20, textAlign: 'center' }}>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent), var(--accent2))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700 }}>
              {user?.name?.[0]?.toUpperCase() || '田'}
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600 }}>{user?.name || 'Student'}</div>
              <div style={{ fontSize: 10, color: 'var(--accent2)', fontFamily: 'Space Mono, monospace' }}>JLPT {user?.jlpt_level || 'N5'}</div>
            </div>
          </div>
          <button
            onClick={() => { logout(); router.push('/login'); }}
            style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--muted)', fontSize: 11, fontFamily: 'Syne, sans-serif', fontWeight: 600, cursor: 'pointer' }}
          >
            Logout
          </button>
        </div>
      </aside>

      <main style={{ marginLeft: 240, flex: 1, minHeight: '100vh' }} className="app-main">
        {children}
      </main>
      <style jsx global>{`
        @media (max-width: 960px) {
          .mobile-nav-toggle { display: block !important; }
          .mobile-closed { transform: translateX(-100%); transition: transform 0.2s ease; }
          .mobile-open { transform: translateX(0); transition: transform 0.2s ease; }
          .app-main { margin-left: 0 !important; padding-top: 64px; }
        }
      `}</style>
    </div>
  );
}
