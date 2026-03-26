import { useState, useRef, useEffect, useCallback } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { conversationApi } from '@/services/api';
import { useAuthStore } from '@/hooks/useAuthStore';
import { useRecorder } from '@/hooks/useRecorder';
import type { ChatMessage } from '@/types';
import toast from 'react-hot-toast';
import axios from 'axios';

const TOPICS = [
  { id: 'restaurant', label: '🍜 Restaurant', keywords: 'restaurant order food' },
  { id: 'shopping', label: '🛒 Shopping', keywords: 'shopping buy clothes price' },
  { id: 'travel', label: '✈️ Travel', keywords: 'travel Tokyo station map' },
  { id: 'work', label: '💼 Work', keywords: 'work office meeting boss' },
];

let msgIdCounter = 0;
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function ConversationPage() {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<ChatMessage[]>([{
    id: 'init',
    type: 'ai',
    jp: 'こんにちは！今日は何を練習しますか？(Konnichiwa! Kyo wa nani wo renshu shimasu ka?)',
    en: 'Hello! What would you like to practice today?',
    tanglish: 'Vanakkam! Indha naal enna practice pannalaam?',
    text: '',
    timestamp: new Date(),
  }]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'text' | 'speech' | 'keyword'>('text');
  const [loading, setLoading] = useState(false);
  const {
    isRecording,
    audioBlob,
    error: recorderError,
    startRecording,
    stopRecording,
    reset: resetRec,
  } = useRecorder();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const history = useRef<{ role: string; content: string }[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => () => {
    audioRef.current?.pause();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    if (recorderError) {
      toast.error(recorderError);
    }
  }, [recorderError]);

  const addMsg = (msg: Omit<ChatMessage, 'id'>) => {
    const id = String(++msgIdCounter);
    setMessages((prev) => [...prev, { ...msg, id }]);
  };

  const resolveAudioUrl = (audioUrl?: string) => {
    if (!audioUrl) return null;
    if (/^https?:\/\//i.test(audioUrl)) return audioUrl;
    return `${API_URL}${audioUrl.startsWith('/') ? audioUrl : `/${audioUrl}`}`;
  };

  const speakFallback = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) return false;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ja-JP';
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
    return true;
  };

  const playResponseAudio = async (audioUrl: string | undefined, text: string) => {
    const resolvedUrl = resolveAudioUrl(audioUrl);

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (resolvedUrl) {
      try {
        const audio = new Audio(resolvedUrl);
        audioRef.current = audio;
        await audio.play();
        return;
      } catch (err) {
        console.error('Audio playback error:', err);
      }
    }

    if (!speakFallback(text)) {
      toast.error('Voice playback is unavailable right now');
    }
  };

  const handleSpeechSend = useCallback(async () => {
    if (!audioBlob) return;
    setLoading(true);
    try {
      const res = await conversationApi.speech(audioBlob, user?.jlpt_level || 'N4');
      addMsg({
        type: 'ai',
        text: '',
        jp: res.jp,
        en: res.en,
        tanglish: res.tanglish,
        audio_url: res.audio_url,
        timestamp: new Date(),
      });
      await playResponseAudio(res.audio_url, res.jp);
    } catch (error) {
      console.error('Speech processing error:', error);
      const detail = axios.isAxiosError(error)
        ? error.response?.data?.detail || error.message
        : 'Speech processing failed.';
      toast.error(typeof detail === 'string' ? detail : 'Speech processing failed.');
    } finally {
      setLoading(false);
      resetRec();
    }
  }, [audioBlob, user?.jlpt_level, resetRec]);

  useEffect(() => {
    if (audioBlob && !isRecording) {
      void handleSpeechSend();
    }
  }, [audioBlob, isRecording, handleSpeechSend]);

  const sendMessage = async (text?: string) => {
    const userText = text || input.trim();
    if (!userText || loading) return;
    setInput('');
    setLoading(true);

    addMsg({ type: 'user', text: userText, jp: userText, en: '', tanglish: '', timestamp: new Date() });
    history.current.push({ role: 'user', content: userText });

    try {
      let res;
      if (mode === 'keyword') {
        res = await conversationApi.keyword({ keywords: userText, level: user?.jlpt_level || 'N4' });
      } else {
        res = await conversationApi.text({
          text: userText,
          level: user?.jlpt_level || 'N4',
          history: history.current,
        });
      }
      addMsg({
        type: 'ai',
        text: '',
        jp: res.jp,
        en: res.en,
        tanglish: res.tanglish,
        audio_url: res.audio_url,
        vocab_highlights: res.vocab_highlights,
        timestamp: new Date(),
      });
      history.current.push({ role: 'assistant', content: res.jp });
      await playResponseAudio(res.audio_url, res.jp);
    } catch (err) {
      console.error('Conversation error:', err);
      toast.error('AI is thinking... try again in a moment');
    } finally {
      setLoading(false);
    }
  };

  const handleMic = async () => {
    if (mode !== 'speech') {
      toast.error('Switch to Speech mode to use the microphone.');
      return;
    }

    if (isRecording) stopRecording();
    else await startRecording();
  };

  return (
    <AppLayout>
      <div style={{ padding: '20px 32px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 20, fontWeight: 800 }}>会話練習 · AI Conversation</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#2ecc71', display: 'inline-block' }} />
          <span style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'Space Mono, monospace' }}>Sensei AI · {user?.jlpt_level}</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, padding: 20, height: 'calc(100vh - 73px)' }}>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {messages.map((msg) => (
              <div key={msg.id} style={{ maxWidth: '80%', alignSelf: msg.type === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  padding: '12px 16px',
                  borderRadius: 14,
                  background: msg.type === 'user' ? 'var(--accent)' : 'var(--surface2)',
                  border: msg.type === 'ai' ? '1px solid var(--border)' : 'none',
                  borderBottomRightRadius: msg.type === 'user' ? 4 : 14,
                  borderBottomLeftRadius: msg.type === 'ai' ? 4 : 14,
                }}>
                  {msg.type === 'user' ? (
                    <div style={{ fontSize: 14, color: 'white' }}>{msg.jp || msg.text}</div>
                  ) : (
                    <>
                      {msg.jp && <div style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 17, marginBottom: 6, color: 'var(--text)', lineHeight: 1.7 }}>{msg.jp}</div>}
                      {msg.en && <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 3 }}>{msg.en}</div>}
                      {msg.tanglish && <div style={{ fontSize: 11, color: 'var(--accent3)', fontFamily: 'Space Mono, monospace' }}>🇮🇳 {msg.tanglish}</div>}
                      {msg.audio_url && (
                        <button
                          onClick={() => { void playResponseAudio(msg.audio_url, msg.jp || msg.text); }}
                          style={{ marginTop: 8, fontSize: 11, color: 'var(--muted)', background: 'none', border: '1px solid var(--border)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontFamily: 'Syne, sans-serif' }}
                        >
                          🔊 Play
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ maxWidth: '80%', alignSelf: 'flex-start' }}>
                <div style={{ padding: '14px 18px', borderRadius: 14, background: 'var(--surface2)', border: '1px solid var(--border)', borderBottomLeftRadius: 4 }}>
                  <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div style={{ padding: '14px 16px', borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              {(['text', 'speech', 'keyword'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  style={{ padding: '5px 12px', borderRadius: 100, fontSize: 11, fontWeight: 700, cursor: 'pointer', border: '1px solid', borderColor: mode === m ? 'var(--accent)' : 'var(--border)', background: mode === m ? 'var(--accent)' : 'transparent', color: mode === m ? 'white' : 'var(--muted)', fontFamily: 'Syne, sans-serif', transition: 'all 0.2s' }}
                >
                  {m === 'text' ? '✏️ Text' : m === 'speech' ? '🎙 Speech' : '🏷 Keywords'}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                placeholder={mode === 'keyword' ? 'Type keywords: restaurant food order...' : mode === 'speech' ? 'Press mic to speak...' : 'Type in English or Japanese...'}
                style={{ flex: 1, background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 9, padding: '11px 14px', color: 'var(--text)', fontFamily: 'Syne, sans-serif', fontSize: 14, outline: 'none' }}
              />
              <button
                onClick={handleMic}
                disabled={loading}
                title={mode === 'speech' ? 'Record speech' : 'Switch to Speech mode first'}
                style={{ width: 44, height: 44, borderRadius: '50%', border: isRecording ? 'none' : '1px solid var(--border)', background: isRecording ? 'var(--accent)' : mode === 'speech' ? 'var(--surface2)' : 'rgba(255,255,255,0.05)', color: 'var(--text)', fontSize: 18, cursor: mode === 'speech' ? 'pointer' : 'not-allowed', transition: 'all 0.2s', animation: isRecording ? 'pulse 1s infinite' : 'none', opacity: mode === 'speech' ? 1 : 0.45 }}
              >
                {isRecording ? '⏹' : '🎙'}
              </button>
              <button
                onClick={() => sendMessage()}
                style={{ padding: '11px 20px', borderRadius: 9, border: 'none', background: 'var(--accent)', color: 'white', fontWeight: 700, fontFamily: 'Syne, sans-serif', cursor: 'pointer' }}
              >
                送る
              </button>
            </div>
            {mode === 'speech' && (
              <div style={{ marginTop: 8, fontSize: 12, color: recorderError ? 'var(--accent)' : 'var(--muted)' }}>
                {recorderError || (isRecording ? 'Recording from your microphone now.' : 'Speech mode sends your recording to the local API on port 8000.')}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, overflowY: 'auto' }}>
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--muted)', marginBottom: 12, fontFamily: 'Space Mono, monospace' }}>Suggested Topics</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {TOPICS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => sendMessage(t.keywords)}
                  style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--muted)', fontSize: 11, fontFamily: 'Syne, sans-serif', cursor: 'pointer', transition: 'all 0.2s' }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--accent)';
                    (e.currentTarget as HTMLButtonElement).style.color = 'var(--accent)';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)';
                    (e.currentTarget as HTMLButtonElement).style.color = 'var(--muted)';
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--muted)', marginBottom: 12, fontFamily: 'Space Mono, monospace' }}>Useful Phrases</div>
            {[
              { jp: 'すみません', en: 'Excuse me' },
              { jp: 'もう一度お願いします', en: 'Please say it again' },
              { jp: 'わかりません', en: "I don't understand" },
              { jp: 'ゆっくり話してください', en: 'Please speak slowly' },
            ].map((p, i) => (
              <div key={i} style={{ padding: '8px 0', borderBottom: i < 3 ? '1px solid var(--border)' : 'none' }}>
                <div style={{ fontFamily: 'Noto Serif JP, serif', fontSize: 15, color: 'var(--text)', cursor: 'pointer' }} onClick={() => sendMessage(p.jp)}>{p.jp}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>{p.en}</div>
              </div>
            ))}
          </div>

          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--muted)', marginBottom: 8, fontFamily: 'Space Mono, monospace' }}>Session</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
              <span style={{ color: 'var(--muted)' }}>Messages</span>
              <span style={{ fontFamily: 'Space Mono, monospace', fontWeight: 700 }}>{messages.length}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: 'var(--muted)' }}>Mode</span>
              <span style={{ fontFamily: 'Space Mono, monospace', fontWeight: 700, color: 'var(--accent2)' }}>{mode.toUpperCase()}</span>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
