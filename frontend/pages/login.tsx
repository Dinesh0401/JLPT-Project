import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { authApi } from '@/services/api';
import { useAuthStore } from '@/hooks/useAuthStore';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const authData = await authApi.login(email, password);
      localStorage.setItem('jp_token', authData.access_token);

      // Update auth store
      setAuth(authData.user);

      toast.success('ようこそ！ Welcome back!');
      router.push('/dashboard');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid email or password';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      position: 'relative', zIndex: 1,
    }}>
      <div style={{
        width: 420, background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 16, padding: 40,
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 48, color: 'var(--accent)', lineHeight: 1 }}>日本語</div>
          <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 9, color: 'var(--muted)', letterSpacing: 3, marginTop: 6, textTransform: 'uppercase' }}>AI Learning Platform</div>
          <div style={{ fontSize: 14, color: 'var(--muted)', marginTop: 16 }}>Sign in to continue learning</div>
        </div>

        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, display: 'block', marginBottom: 6, fontFamily: 'Space Mono, monospace' }}>Email</label>
            <input
              type="email" value={email} onChange={e => setEmail(e.target.value)} required
              placeholder="you@example.com"
              style={{
                width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)',
                borderRadius: 8, padding: '12px 14px', color: 'var(--text)',
                fontFamily: 'Syne, sans-serif', fontSize: 14, outline: 'none',
              }}
            />
          </div>

          <div style={{ marginBottom: 24 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, display: 'block', marginBottom: 6, fontFamily: 'Space Mono, monospace' }}>Password</label>
            <input
              type="password" value={password} onChange={e => setPassword(e.target.value)} required
              placeholder="••••••••"
              style={{
                width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)',
                borderRadius: 8, padding: '12px 14px', color: 'var(--text)',
                fontFamily: 'Syne, sans-serif', fontSize: 14, outline: 'none',
              }}
            />
          </div>

          <button
            type="submit" disabled={loading}
            style={{
              width: '100%', padding: '13px', borderRadius: 9, border: 'none',
              background: loading ? 'var(--border)' : 'var(--accent)', color: 'white',
              fontSize: 15, fontWeight: 700, fontFamily: 'Syne, sans-serif',
              cursor: loading ? 'not-allowed' : 'pointer', transition: 'all 0.2s',
            }}
          >
            {loading ? 'Signing in...' : 'ログイン Sign In'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--muted)' }}>
          No account?{' '}
          <Link href="/register" style={{ color: 'var(--accent2)', textDecoration: 'none', fontWeight: 700 }}>
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}
