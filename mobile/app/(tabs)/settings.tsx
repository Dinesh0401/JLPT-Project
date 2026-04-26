import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { useSettings, JLPT, Character } from '../../hooks/useSettings';
import { useAuthStore } from '../../hooks/useAuth';

const LEVELS: JLPT[] = ['N5', 'N4', 'N3', 'N2', 'N1'];
const CHARACTERS: Character[] = ['kawaii', 'strict', 'shiba'];

export default function Settings() {
  const s = useSettings();
  const { signOut, session } = useAuthStore();
  const [http, setHttp] = useState(s.backendHttp);
  const [ws, setWs] = useState(s.backendWs);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView contentContainerStyle={styles.wrap}>
        <Text style={styles.user}>{session?.user?.email ?? 'anonymous'}</Text>

        <Text style={styles.section}>JLPT level</Text>
        <View style={styles.row}>
          {LEVELS.map((l) => (
            <Pressable
              key={l}
              style={[styles.pill, s.level === l && styles.pillActive]}
              onPress={() => s.set({ level: l })}
            >
              <Text
                style={[
                  styles.pillText,
                  s.level === l && styles.pillTextActive,
                ]}
              >
                {l}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.section}>Sensei personality</Text>
        <View style={styles.row}>
          {CHARACTERS.map((c) => (
            <Pressable
              key={c}
              style={[styles.pill, s.character === c && styles.pillActive]}
              onPress={() => s.set({ character: c })}
            >
              <Text
                style={[
                  styles.pillText,
                  s.character === c && styles.pillTextActive,
                ]}
              >
                {c}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.section}>Backend HTTP</Text>
        <TextInput
          style={styles.input}
          value={http}
          onChangeText={setHttp}
          autoCapitalize="none"
          placeholder="http://192.168.x.x:8000"
        />

        <Text style={styles.section}>Backend WebSocket</Text>
        <TextInput
          style={styles.input}
          value={ws}
          onChangeText={setWs}
          autoCapitalize="none"
          placeholder="ws://192.168.x.x:8000/ws/voice-agent"
        />

        <Pressable
          style={styles.btn}
          onPress={() => s.set({ backendHttp: http, backendWs: ws })}
        >
          <Text style={styles.btnText}>Save backend URLs</Text>
        </Pressable>

        <Pressable
          style={[styles.btn, { backgroundColor: '#777', marginTop: 16 }]}
          onPress={signOut}
        >
          <Text style={styles.btnText}>Sign out</Text>
        </Pressable>

        <Text style={styles.footer}>
          Stack: kotoba-whisper • qwen2.5 • VOICEVOX • all free, local.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, gap: 8 },
  user: { color: '#666', fontSize: 14, marginBottom: 8 },
  section: { marginTop: 12, marginBottom: 6, color: '#555', fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 999,
  },
  pillActive: { backgroundColor: '#e91e63', borderColor: '#e91e63' },
  pillText: { color: '#333' },
  pillTextActive: { color: '#fff', fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    borderRadius: 8,
  },
  btn: {
    backgroundColor: '#e91e63',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  btnText: { color: '#fff', fontWeight: '700' },
  footer: {
    marginTop: 24,
    color: '#aaa',
    fontSize: 11,
    textAlign: 'center',
  },
});
