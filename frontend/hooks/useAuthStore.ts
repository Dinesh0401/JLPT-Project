/**
 * Zustand global auth store with Supabase integration.
 * Manages authentication state and syncs with Supabase.
 */

import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import type { User as SupabaseUser } from '@supabase/supabase-js';

interface User {
  id: string;
  email: string;
  name: string;
  jlpt_level: string;
}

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
      await supabase.auth.signOut();
      set({ user: null, isAuthenticated: false, loading: false });
    } catch (error) {
      console.error('Logout error:', error);
    }
  },

  hydrate: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (session?.user) {
        // Fetch user profile from user_profiles table
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (profile) {
          set({
            user: {
              id: session.user.id,
              email: session.user.email || '',
              name: profile.name,
              jlpt_level: profile.jlpt_level,
            },
            isAuthenticated: true,
            loading: false,
          });
        } else {
          set({ user: null, isAuthenticated: false, loading: false });
        }
      } else {
        set({ user: null, isAuthenticated: false, loading: false });
      }
    } catch (error) {
      console.error('Hydration error:', error);
      set({ user: null, isAuthenticated: false, loading: false });
    }
  },
}));
