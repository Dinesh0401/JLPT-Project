import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type JLPT = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
export type Character = 'kawaii' | 'strict' | 'shiba';

interface SettingsState {
  level: JLPT;
  character: Character;
  voiceId: number;
  backendHttp: string;
  backendWs: string;
  onboarded: boolean;
  set: (partial: Partial<SettingsState>) => void;
  completeOnboarding: () => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      level: 'N4',
      character: 'kawaii',
      voiceId: 2,
      backendHttp: process.env.EXPO_PUBLIC_BACKEND_HTTP_URL ?? 'http://192.168.1.100:8000',
      backendWs: process.env.EXPO_PUBLIC_BACKEND_WS_URL ?? 'ws://192.168.1.100:8000/ws/voice-agent',
      onboarded: false,
      set: (partial) => set(partial),
      completeOnboarding: () => set({ onboarded: true }),
    }),
    {
      name: 'jlpt-sensei-settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        level: state.level,
        character: state.character,
        voiceId: state.voiceId,
        onboarded: state.onboarded,
        // Exclude backend URLs so they always reload from .env.local!
      }),
    },
  ),
);
