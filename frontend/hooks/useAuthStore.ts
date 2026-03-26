/**
 * Zustand global auth store with Supabase integration.
 * Manages authentication state and syncs with Supabase.
 */

import { create } from 'zustand';
import { authApi } from '@/services/api';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  setAuth: (user: User) => void;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  loading: true,

  setAuth: (user) => {
    set({ user, isAuthenticated: true, loading: false });
  },

  logout: async () => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('jp_token');
      }
      set({ user: null, isAuthenticated: false, loading: false });
    } catch (error) {
      console.error('Logout error:', error);
    }
  },

  hydrate: async () => {
    try {
      if (typeof window === 'undefined') {
        set({ user: null, isAuthenticated: false, loading: false });
        return;
      }

      const token = localStorage.getItem('jp_token');
      if (!token) {
        set({ user: null, isAuthenticated: false, loading: false });
        return;
      }

      const me = await authApi.me();
      set({
        user: me,
        isAuthenticated: true,
        loading: false,
      });
    } catch (error) {
      console.error('Hydration error:', error);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('jp_token');
      }
      set({ user: null, isAuthenticated: false, loading: false });
    }
  },
}));
