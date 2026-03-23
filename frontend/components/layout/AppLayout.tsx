'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/hooks/useAuthStore';
import clsx from 'clsx';

const NAV_ITEMS = [
  { href: '/dashboard',     label: 'Dashboard',     icon: '⊞' },
  { href: '/vocabulary',    label: 'Vocabulary',    icon: '漢' },
  { href: '/grammar',       label: 'Grammar',       icon: '文' },
  { href: '/exam',          label: 'JLPT Exam',     icon: '📝' },
  { href: '/conversation',  label: 'Conversation',  icon: '🎙' },
  { href: '/pronunciation', label: 'Pronunciation', icon: '🔊' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, hydrate, logout } = useAuthStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) return null;

  return (
    <div className="flex min-h-screen" style={{ position: 'relative', zIndex: 1 }}>
      {/* SIDEBAR */}
      <aside
        style={{
          width: 220,
          background: 'var(--surface)',
          borderRight: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: 100,
        }}
      >
        {/* Logo */}
        <div style={{ padding: '24px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 28, color: 'var(--accent)', lineHeight: 1 }}>
            日本語
          </div>
          <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 8, color: 'var(--muted)', letterSpacing: 3, textTransform: 'uppercase', marginTop: 4 }}>
            AI Learning Platform
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '16px 0' }}>
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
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

        {/* User footer */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div
              style={{
                width: 32, height: 32, borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13, fontWeight: 700,
              }}
            >
              {user?.name?.[0]?.toUpperCase() || '田'}
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600 }}>{user?.name || 'User'}</div>
              <div style={{ fontSize: 10, color: 'var(--accent2)', fontFamily: 'Space Mono, monospace' }}>
                JLPT {user?.jlpt_level || 'N5'}
              </div>
            </div>
          </div>
          <button
            onClick={() => { logout(); router.push('/login'); }}
            style={{
              width: '100%', padding: '7px', borderRadius: 7,
              border: '1px solid var(--border)', background: 'transparent',
              color: 'var(--muted)', fontSize: 11, fontFamily: 'Syne, sans-serif',
              fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
            }}
          >
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <main style={{ marginLeft: 220, flex: 1, minHeight: '100vh' }}>
        {children}
      </main>
    </div>
  );
}
