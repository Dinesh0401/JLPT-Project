/**
 * MERGED SENSEI TAB — Live Voice, Text, and Keyword modes.
 */
import { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useSendTextConversation, useSendKeywordConversation } from '../../lib/queries';
import { useSettings } from '../../hooks/useSettings';
import { useVoiceSession } from '../../hooks/useVoiceSession';
import { Sensei } from '../../components/Sensei';
import { MicButton } from '../../components/MicButton';
import { Screen, Button, Pill, LoadingState } from '../../components/ui';
import { colors, spacing, radius, fontSize } from '../../lib/theme';

type Mode = 'live' | 'text' | 'keyword';

interface Msg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  reading?: string;
  translation?: string;
}

export default function SenseiScreen() {
  const { level } = useSettings();
  const [mode, setMode] = useState<Mode>('live');

  // Live Mode state
  const { connected, sensei: voiceState, turn, phonemes, recording, startTurn, endTurn } = useVoiceSession();
  const [speakingStart, setSpeakingStart] = useState<number | null>(null);
  const prevSensei = useRef(voiceState);

  // Text/Keyword Mode state
  const [input, setInput] = useState('');
  const [chat, setChat] = useState<Msg[]>([]);
  const textMut = useSendTextConversation();
  const kwMut = useSendKeywordConversation();

  useEffect(() => {
    if (voiceState === 'speaking' && prevSensei.current !== 'speaking') setSpeakingStart(Date.now());
    else if (voiceState !== 'speaking') setSpeakingStart(null);
    prevSensei.current = voiceState;
  }, [voiceState]);

  const handleSendText = async () => {
    if (!input.trim()) return;
    const msg = input.trim();
    setInput('');
    setChat((prev) => [...prev, { id: Date.now().toString(), role: 'user', text: msg }]);
    
    try {
      let res;
      if (mode === 'keyword') {
        const keywords = msg.split(/[,\s]+/).filter(Boolean);
        res = await kwMut.mutateAsync({ keywords, jlpt_level: level });
      } else {
        res = await textMut.mutateAsync({ text: msg, jlpt_level: level });
      }
      setChat((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: res.jp,
          translation: res.en,
        },
      ]);
    } catch (e) {
      setChat((prev) => [...prev, { id: Date.now().toString(), role: 'assistant', text: 'Error communicating with sensei.' }]);
    }
  };

  const isPending = textMut.isPending || kwMut.isPending;
  const showChat = mode === 'text' || mode === 'keyword';

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        {/* Top: Avatar */}
        <View style={styles.avatarZone}>
          <Sensei state={showChat ? (isPending ? 'thinking' : 'idle') : voiceState} phonemes={showChat ? [] : phonemes} speakingStartedAt={speakingStart} />
        </View>

        {/* Mode Selector */}
        <View style={styles.modeTabs}>
          <Pill label="Live Voice" active={mode === 'live'} onPress={() => setMode('live')} />
          <Pill label="Text Chat" active={mode === 'text'} onPress={() => setMode('text')} />
          <Pill label="Keywords" active={mode === 'keyword'} onPress={() => setMode('keyword')} />
        </View>

        {/* Bottom: Dynamic Content based on mode */}
        {mode === 'live' ? (
          <View style={styles.liveZone}>
            <Text style={styles.status}>{connected ? '● Connected to Sensei' : '○ Disconnected'}</Text>
            <View style={styles.liveTranscript}>
              <Text style={styles.userText}>{turn.userText || '...'}</Text>
              <Text style={styles.agentText}>{turn.agentJp || '...'}</Text>
            </View>
            <View style={styles.micWrap}>
              <MicButton recording={recording} onStart={startTurn} onStop={endTurn} />
            </View>
          </View>
        ) : (
          <View style={styles.chatZone}>
            <ScrollView contentContainerStyle={styles.chatScroll} showsVerticalScrollIndicator={false}>
              {chat.map((m) => (
                <View key={m.id} style={[styles.bubble, m.role === 'user' ? styles.bubbleUser : styles.bubbleAgent]}>
                  <Text style={[styles.msgText, m.role === 'user' ? styles.msgUser : styles.msgAgent]}>{m.text}</Text>
                  {m.translation && <Text style={styles.translation}>{m.translation}</Text>}
                </View>
              ))}
              {isPending && <Text style={styles.typing}>Sensei is typing...</Text>}
            </ScrollView>
            
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                placeholder={mode === 'keyword' ? "e.g. apple, red, buy" : "Type in Japanese or English..."}
                placeholderTextColor={colors.textDim}
                value={input}
                onChangeText={setInput}
                onSubmitEditing={handleSendText}
                returnKeyType="send"
              />
              <Button title="Send" onPress={handleSendText} style={styles.sendBtn} disabled={!input.trim() || isPending} />
            </View>
          </View>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  avatarZone: { height: 250, justifyContent: 'flex-end', alignItems: 'center' },
  modeTabs: { flexDirection: 'row', justifyContent: 'center', gap: 12, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  
  // Live Mode
  liveZone: { flex: 1, padding: spacing.lg, justifyContent: 'space-between' },
  status: { textAlign: 'center', color: colors.textMuted, fontSize: fontSize.caption },
  liveTranscript: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  userText: { fontSize: 20, color: colors.textMuted, marginBottom: spacing.md, fontStyle: 'italic' },
  agentText: { fontSize: 24, color: colors.text, fontWeight: 'bold' as any, textAlign: 'center' },
  micWrap: { alignItems: 'center', paddingBottom: spacing.xxl },

  // Chat Mode
  chatZone: { flex: 1, paddingHorizontal: spacing.md },
  chatScroll: { paddingVertical: spacing.md, flexGrow: 1, justifyContent: 'flex-end' },
  bubble: { maxWidth: '80%', padding: 12, borderRadius: radius.lg, marginBottom: 8 },
  bubbleUser: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleAgent: { alignSelf: 'flex-start', backgroundColor: colors.surfaceAlt, borderBottomLeftRadius: 4 },
  msgText: { fontSize: 16 },
  msgUser: { color: '#fff' },
  msgAgent: { color: colors.text },
  translation: { fontSize: 14, color: colors.textMuted, marginTop: 4, fontStyle: 'italic' },
  typing: { color: colors.textDim, fontSize: 12, alignSelf: 'flex-start', marginLeft: 8 },
  
  inputRow: { flexDirection: 'row', paddingVertical: spacing.sm, gap: 8, paddingBottom: spacing.xl },
  input: { flex: 1, backgroundColor: colors.surfaceAlt, color: colors.text, borderRadius: radius.pill, paddingHorizontal: 16, height: 44 },
  sendBtn: { height: 44, borderRadius: radius.pill },
});
