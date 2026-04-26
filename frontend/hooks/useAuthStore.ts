/**
 * Zustand global auth store.
 *
 * Auth is currently disabled for local development — every visitor is treated
 * as the same stub user so the app opens directly to the dashboard. The
 * Supabase wiring is preserved so we can flip auth back on later by restoring
 * the previous hydrate logic from git history.
 */

import { create } from 'zustand';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  setAuth: (user: User) => void;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
}

const DEV_USER: User = {
  id: 1,
  name: 'Dev User',
  email: 'dev@local',
  jlpt_level: 'N5',
  created_at: new Date().toISOString(),
};

export const useAuthStore = create<AuthState>((set) => ({
  user: DEV_USER,
  isAuthenticated: true,
  loading: false,

  setAuth: (user) => {
    set({ user, isAuthenticated: true, loading: false });
  },

  logout: async () => {
    // No-op while auth is disabled. Restore Supabase signOut here when re-enabling.
    set({ user: DEV_USER, isAuthenticated: true, loading: false });
  },

  hydrate: async () => {
    set({ user: DEV_USER, isAuthenticated: true, loading: false });
  },
}));
