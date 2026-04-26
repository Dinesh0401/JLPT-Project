/**
 * HIRAGANA screen — 5-column character grid with tap-to-detail modal.
 */
import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Modal } from 'react-native';
import { useHiragana } from '../../../lib/queries';
import { Screen, Card, Button, LoadingState, ErrorState } from '../../../components/ui';
import { colors, spacing, radius, fontSize, fontWeight, shadow } from '../../../lib/theme';
import type { CharacterLessonItem } from '../../../lib/types';

export default function HiraganaScreen() {
  const { data, isLoading, error } = useHiragana();
  const [selected, setSelected] = useState<CharacterLessonItem | null>(null);

  if (isLoading) return <LoadingState message="Loading ひらがな..." />;
  if (error) return <ErrorState message="Couldn't load hiragana data" />;

  const items = data?.items ?? [];

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.subtitle}>{data?.subtitle}</Text>
        <View style={styles.grid}>
          {items.map((item, i) => (
            <Pressable
              key={i}
              style={({ pressed }) => [styles.charCell, pressed && styles.charPressed]}
              onPress={() => setSelected(item)}
            >
              <Text style={styles.charText}>{item.character ?? item.kanji ?? '?'}</Text>
              <Text style={styles.romajiText}>{item.romaji ?? ''}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* Detail Modal */}
      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalChar}>{selected?.character ?? selected?.kanji ?? ''}</Text>
            <Text style={styles.modalRomaji}>{selected?.romaji ?? ''}</Text>
            <Text style={styles.modalMeaning}>{selected?.meaning ?? ''}</Text>
            {selected?.example && <Text style={styles.modalExample}>例: {selected.example}</Text>}
            {selected?.mnemonic && (
              <Card style={styles.mnemonicCard}>
                <Text style={styles.mnemonicLabel}>💡 Memory Hint</Text>
                <Text style={styles.mnemonicText}>{selected.mnemonic}</Text>
              </Card>
            )}
            <Button title="Close" variant="outline" onPress={() => setSelected(null)} style={{ marginTop: spacing.lg }} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.md },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginBottom: spacing.md, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  charCell: {
    width: 62,
    height: 72,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  charPressed: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  charText: { fontSize: fontSize.jp - 8, color: colors.text, fontWeight: fontWeight.bold as any },
  romajiText: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xxl,
    paddingBottom: 40,
    alignItems: 'center',
  },
  modalChar: { fontSize: 80, color: colors.text },
  modalRomaji: { fontSize: fontSize.h2, color: colors.primary, fontWeight: fontWeight.bold as any, marginTop: spacing.sm },
  modalMeaning: { fontSize: fontSize.subtitle, color: colors.textMuted, marginTop: spacing.sm },
  modalExample: { fontSize: fontSize.body, color: colors.text, marginTop: spacing.md },
  mnemonicCard: { marginTop: spacing.lg, width: '100%' },
  mnemonicLabel: { fontSize: fontSize.small, color: colors.yellow, fontWeight: fontWeight.semibold as any },
  mnemonicText: { fontSize: fontSize.body, color: colors.text, marginTop: spacing.xs },
});
