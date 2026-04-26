import { useState } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet } from 'react-native';
import { useSettings, JLPT, Character } from '../../../hooks/useSettings';
import { useAuthStore } from '../../../hooks/useAuth';
import { Screen, Card, Pill, Button } from '../../../components/ui';
import { colors, spacing, radius, fontSize } from '../../../lib/theme';

const LEVELS: JLPT[] = ['N5', 'N4', 'N3', 'N2', 'N1'];
const CHARACTERS: Character[] = ['kawaii', 'strict', 'shiba'];

export default function SettingsScreen() {
  const s = useSettings();
  const { signOut, session } = useAuthStore();
  const [http, setHttp] = useState(s.backendHttp);
  const [ws, setWs] = useState(s.backendWs);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.user}>{session?.user?.email ?? 'anonymous'}</Text>

        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>JLPT Level</Text>
          <View style={styles.row}>
            {LEVELS.map((l) => (
              <Pill key={l} label={l} active={s.level === l} onPress={() => s.set({ level: l })} />
            ))}
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Sensei Personality</Text>
          <View style={styles.row}>
            {CHARACTERS.map((c) => (
              <Pill key={c} label={c} active={s.character === c} onPress={() => s.set({ character: c })} />
            ))}
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Backend Configuration</Text>
          
          <Text style={styles.label}>HTTP URL</Text>
          <TextInput
            style={styles.input}
            value={http}
            onChangeText={setHttp}
            autoCapitalize="none"
            placeholderTextColor={colors.textDim}
          />

          <Text style={[styles.label, { marginTop: spacing.md }]}>WebSocket URL</Text>
          <TextInput
            style={styles.input}
            value={ws}
            onChangeText={setWs}
            autoCapitalize="none"
            placeholderTextColor={colors.textDim}
          />

          <Button
            title="Save URLs"
            onPress={() => s.set({ backendHttp: http, backendWs: ws })}
            style={{ marginTop: spacing.lg }}
          />
        </Card>

        <Button
          title="Sign out"
          variant="outline"
          onPress={signOut}
          style={styles.signOutBtn}
        />

        <Text style={styles.footer}>
          Stack: kotoba-whisper • qwen2.5 • VOICEVOX • all free, local.
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.md, paddingBottom: 60 },
  user: { color: colors.textMuted, fontSize: 14, marginBottom: spacing.lg, textAlign: 'center' },
  card: { marginBottom: spacing.lg, padding: spacing.lg },
  sectionTitle: { fontSize: fontSize.subtitle, fontWeight: 'bold' as any, color: colors.text, marginBottom: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  
  label: { fontSize: 14, color: colors.textMuted, marginBottom: 4 },
  input: {
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    borderRadius: radius.md,
  },
  
  signOutBtn: { marginTop: spacing.md, borderColor: colors.danger },
  footer: { marginTop: spacing.xxxl, color: colors.textDim, fontSize: 11, textAlign: 'center' },
});
