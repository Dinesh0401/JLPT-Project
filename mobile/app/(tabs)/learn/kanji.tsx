import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Modal } from 'react-native';
import { useKanji } from '../../../lib/queries';
import { Screen, Card, Button, LoadingState, ErrorState } from '../../../components/ui';
import { colors, spacing, radius, fontSize, fontWeight, shadow } from '../../../lib/theme';
import type { CharacterLessonItem } from '../../../lib/types';

export default function KanjiScreen() {
  const { data, isLoading, error } = useKanji();
  const [sel, setSel] = useState<CharacterLessonItem | null>(null);
  if (isLoading) return <LoadingState message="Loading 漢字..." />;
  if (error) return <ErrorState message="Couldn't load kanji" />;
  const items = data?.items ?? [];
  return (
    <Screen>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.sub}>{data?.subtitle}</Text>
        <View style={s.grid}>
          {items.map((it, i) => (
            <Pressable key={i} style={({ pressed }) => [s.cell, pressed && s.pressed]} onPress={() => setSel(it)}>
              <Text style={s.ch}>{it.kanji ?? it.character ?? '?'}</Text>
              <Text style={s.rom}>{it.meaning?.slice(0, 8) ?? ''}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <Modal visible={!!sel} transparent animationType="slide" onRequestClose={() => setSel(null)}>
        <View style={s.ov}>
          <View style={s.mc}>
            <Text style={s.bigCh}>{sel?.kanji ?? sel?.character ?? ''}</Text>
            {sel?.onyomi && <Text style={s.reading}>音: {sel.onyomi}</Text>}
            {sel?.kunyomi && <Text style={s.reading}>訓: {sel.kunyomi}</Text>}
            <Text style={s.mean}>{sel?.meaning ?? ''}</Text>
            {sel?.examples?.map((ex, i) => (
              <Text key={i} style={s.exText}>{ex.word} — {ex.meaning}</Text>
            ))}
            {sel?.mnemonic && <Text style={s.hint}>💡 {sel.mnemonic}</Text>}
            <Button title="Close" variant="outline" onPress={() => setSel(null)} style={{ marginTop: 16 }} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
const s = StyleSheet.create({
  scroll: { padding: spacing.md },
  sub: { fontSize: fontSize.body, color: colors.textMuted, marginBottom: spacing.md, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  cell: { width: 72, height: 82, backgroundColor: colors.surface, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, ...shadow.card },
  pressed: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  ch: { fontSize: 32, color: colors.text, fontWeight: '700' },
  rom: { fontSize: 10, color: colors.textMuted, marginTop: 2 },
  ov: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  mc: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.xxl, paddingBottom: 40, alignItems: 'center' },
  bigCh: { fontSize: 80, color: colors.text },
  reading: { fontSize: 18, color: colors.blue, marginTop: 6 },
  mean: { fontSize: 17, color: colors.textMuted, marginTop: 8 },
  exText: { fontSize: 14, color: colors.text, marginTop: 4 },
  hint: { fontSize: 15, color: colors.yellow, marginTop: 12 },
});
