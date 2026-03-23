import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/hooks/useAuthStore';
import toast from 'react-hot-toast';

const LEVELS = ['N5', 'N4', 'N3', 'N2'];

export default function RegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [form, setForm] = useState({ name: '', email: '', password: '', jlpt_level: 'N5' });
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      // Sign up with Supabase
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            name: form.name,
            jlpt_level: form.jlpt_level,
          },
        },
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('Registration failed');

      // The user_profiles table will be auto-created by the database trigger
      // Wait a moment for the trigger to complete
      await new Promise(resolve => setTimeout(resolve, 500));

      // Fetch user profile
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profileError) {
        // If profile doesn't exist yet (trigger might be slow), create it manually
        const { data: newProfile, error: createError } = await supabase
          .from('user_profiles')
          .insert({
            id: authData.user.id,
            name: form.name,
            jlpt_level: form.jlpt_level,
          })
          .select()
          .single();

        if (createError) throw createError;

        // Update auth store with new profile
        setAuth({
          id: authData.user.id,
          email: authData.user.email || '',
          name: newProfile.name,
          jlpt_level: newProfile.jlpt_level,
        });
      } else {
        // Update auth store with fetched profile
        setAuth({
          id: authData.user.id,
          email: authData.user.email || '',
          name: profile.name,
          jlpt_level: profile.jlpt_level,
        });
      }

      toast.success('アカウント作成完了！ Account created!');
      router.push('/dashboard');
    } catch (err: any) {
      toast.error(err?.message || 'Registration failed');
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
        width: 440, background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 16, padding: 40,
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 48, color: 'var(--accent)', lineHeight: 1 }}>日本語</div>
          <div style={{ fontSize: 14, color: 'var(--muted)', marginTop: 12 }}>Create your free learning account</div>
        </div>

        <form onSubmit={handleRegister}>
          {[
            { label: 'Full Name', key: 'name', type: 'text', placeholder: 'Tanaka San' },
            { label: 'Email', key: 'email', type: 'email', placeholder: 'you@example.com' },
            { label: 'Password (min 8 chars)', key: 'password', type: 'password', placeholder: '••••••••' },
          ].map(f => (
            <div key={f.key} style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, display: 'block', marginBottom: 6, fontFamily: 'Space Mono, monospace' }}>{f.label}</label>
              <input
                type={f.type} value={(form as any)[f.key]} required
                onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                placeholder={f.placeholder}
                style={{
                  width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)',
                  borderRadius: 8, padding: '12px 14px', color: 'var(--text)',
                  fontFamily: 'Syne, sans-serif', fontSize: 14, outline: 'none',
                }}
              />
            </div>
          ))}

          <div style={{ marginBottom: 24 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1, display: 'block', marginBottom: 8, fontFamily: 'Space Mono, monospace' }}>Your JLPT Level</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {LEVELS.map(lv => (
                <button key={lv} type="button"
                  onClick={() => setForm(prev => ({ ...prev, jlpt_level: lv }))}
                  style={{
                    flex: 1, padding: '9px 0', borderRadius: 7, border: '1px solid',
                    borderColor: form.jlpt_level === lv ? 'var(--accent)' : 'var(--border)',
                    background: form.jlpt_level === lv ? 'var(--accent)' : 'transparent',
                    color: form.jlpt_level === lv ? 'white' : 'var(--muted)',
                    fontSize: 13, fontWeight: 700, fontFamily: 'Space Mono, monospace',
                    cursor: 'pointer', transition: 'all 0.2s',
                  }}
                >{lv}</button>
              ))}
            </div>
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
            {loading ? 'Creating account...' : '登録 Register'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--muted)' }}>
          Already have an account?{' '}
          <Link href="/login" style={{ color: 'var(--accent2)', textDecoration: 'none', fontWeight: 700 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
