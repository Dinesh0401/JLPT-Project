import { useEffect } from 'react';
import type { AppProps } from 'next/app';
import '../styles/globals.css';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from '@/hooks/useAuthStore';

export default function App({ Component, pageProps }: AppProps) {
  const { hydrate } = useAuthStore();

  useEffect(() => {
    // Hydrate auth state on app load
    hydrate();
  }, [hydrate]);

  return (
    <>
      <Component {...pageProps} />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1a1a27',
            color: '#f0eee8',
            border: '1px solid #2a2a3f',
            fontFamily: 'Syne, sans-serif',
          },
        }}
      />
    </>
  );
}
