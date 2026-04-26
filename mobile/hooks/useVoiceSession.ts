import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { AgentSocket, ServerMessage } from '../lib/agentSocket';
import { useAuthStore } from './useAuth';
import { useSettings } from './useSettings';
import { nextSenseiState, SenseiState } from '../lib/senseiState';
import type { PhonemeFrame } from '../lib/phonemeMap';
import {
  startRecording,
  stopRecordingAndReadUri,
  requestMicPermission,
  PlaybackQueue,
} from '../lib/audio';

export interface TurnView {
  userText: string;
  userReading: string;
  agentJp: string;
  agentReading: string;
  agentTanglish: string;
  correction: string | null;
}

export function useVoiceSession() {
  const { session } = useAuthStore();
  const { backendWs, level, character, voiceId } = useSettings();
  const [connected, setConnected] = useState(false);
  const [sensei, setSensei] = useState<SenseiState>('idle');
  const [turn, setTurn] = useState<TurnView>({
    userText: '',
    userReading: '',
    agentJp: '',
    agentReading: '',
    agentTanglish: '',
    correction: null,
  });
  const [phonemes, setPhonemes] = useState<PhonemeFrame[]>([]);
  const [recording, setRecording] = useState(false);

  const sockRef = useRef<AgentSocket | null>(null);
  const recRef = useRef<Audio.Recording | null>(null);
  const playback = useMemo(() => new PlaybackQueue(), []);

  const handleMessage = useCallback((msg: ServerMessage) => {
    if (msg.type === 'asr_partial') {
      setTurn((t) => ({ ...t, userText: msg.text, userReading: msg.reading }));
    } else if (msg.type === 'asr_final') {
      setTurn((t) => ({ ...t, userText: msg.text, userReading: msg.reading }));
      setSensei((s) => nextSenseiState(s, { type: 'asr_final' }));
    } else if (msg.type === 'llm_final') {
      setTurn((t) => ({
        ...t,
        agentJp: msg.jp,
        agentReading: msg.reading,
        agentTanglish: msg.tanglish,
        correction: msg.correction,
      }));
    } else if (msg.type === 'phoneme_frames') {
      setPhonemes(msg.frames);
    } else if (msg.type === 'turn_done') {
      // tts_done transition happens when playback queue drains
    }
  }, []);

  const handleAudio = useCallback(
    async (buf: ArrayBuffer) => {
      const name = `sensei-${Date.now()}.wav`;
      const uri = `${FileSystem.cacheDirectory}${name}`;
      const bytes = new Uint8Array(buf);
      const base64 = arrayBufferToBase64(bytes);
      await FileSystem.writeAsStringAsync(uri, base64, {
        encoding: 'base64',
      });
      setSensei((s) => nextSenseiState(s, { type: 'tts_start' }));
      void playback.enqueue(uri);
    },
    [playback],
  );

  useEffect(() => {
    // Use real auth token if logged in, otherwise use dev-guest token.
    // Backend is in dev_unverified mode so any non-empty token is accepted.
    const token = session?.access_token ?? 'dev-guest';
    const wsUrl = process.env.EXPO_PUBLIC_BACKEND_WS_URL ?? 'ws://192.168.1.100:8000/ws/voice-agent';
    
    const sock = new AgentSocket(wsUrl, token, {
      onOpen: () => {
        setConnected(true);
        sock.sendJson({
          type: 'config',
          jlpt_level: level,
          character,
          voice_id: voiceId,
        });
      },
      onClose: () => setConnected(false),
      onMessage: handleMessage,
      onAudio: handleAudio,
    });
    sockRef.current = sock;
    sock.connect();
    playback.setOnDone(() => {
      setSensei((s) => nextSenseiState(s, { type: 'tts_done' }));
    });
    return () => {
      sock.close();
      sockRef.current = null;
    };
  }, [level, character, voiceId, handleMessage, handleAudio, playback, session]);

  const startTurn = useCallback(async () => {
    if (recording || recRef.current) return; // Prevent multiple recordings
    
    // Interrupt avatar if it's currently speaking
    await playback.stop();
    setPhonemes([]); // Clear lip sync
    
    const ok = await requestMicPermission();
    if (!ok) return;
    setSensei((s) => nextSenseiState(s, { type: 'user_speech_start' }));
    try {
      recRef.current = await startRecording();
      setRecording(true);
    } catch (err) {
      console.warn('Failed to start recording:', err);
      setSensei((s) => nextSenseiState(s, { type: 'user_speech_end' }));
    }
  }, [recording, playback]);

  const endTurn = useCallback(async () => {
    if (!recRef.current) return;
    const rec = recRef.current;
    recRef.current = null;
    setRecording(false);
    
    try {
      const uri = await stopRecordingAndReadUri(rec);
      if (!uri) return;
      const bytes = await FileSystem.readAsStringAsync(uri, {
        encoding: 'base64',
      });
      sockRef.current?.sendJson({
        type: 'audio_blob',
        b64: bytes,
        mime: 'audio/m4a',
      });
      sockRef.current?.sendJson({ type: 'end_turn' });
    } catch (err) {
      console.warn('Failed to end turn:', err);
    } finally {
      setSensei((s) => nextSenseiState(s, { type: 'user_speech_end' }));
    }
  }, []);

  useEffect(() => {
    // Cleanup any lingering recording when unmounting
    return () => {
      if (recRef.current) {
        stopRecordingAndReadUri(recRef.current).catch(() => {});
        recRef.current = null;
      }
    };
  }, []);

  return { connected, sensei, turn, phonemes, recording, startTurn, endTurn };
}

function arrayBufferToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  const g = globalThis as unknown as { btoa?: (s: string) => string };
  if (g.btoa) return g.btoa(binary);
  return Buffer.from(binary, 'binary').toString('base64');
}
