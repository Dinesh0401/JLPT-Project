import { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Modal } from 'react-native';
import { useGrammar } from '../../../lib/queries';
import { Screen, Card, Button, LoadingState, ErrorState } from '../../../components/ui';
import { colors, spacing, radius, fontSize, shadow } from '../../../lib/theme';

export default function GrammarScreen() {
  const { data, isLoading, error } = useGrammar();
  const [sel, setSel] = useState<any>(null);

  if (isLoading) return <LoadingState message="Loading grammar..." />;
  if (error) return <ErrorState message="Couldn't load grammar" />;

  const items = data ?? [];

  return (
    <Screen scroll={false}>
      <FlatList
        data={items}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 80 }}
        renderItem={({ item }) => (
          <Pressable style={({ pressed }) => [s.row, pressed && s.rowPressed]} onPress={() => setSel(item)}>
            <Text style={s.pattern}>{item.pattern}</Text>
            <Text style={s.meaning}>{item.meaning}</Text>
          </Pressable>
        )}
        ListEmptyComponent={<Text style={s.empty}>No grammar patterns found</Text>}
      />
      <Modal visible={!!sel} transparent animationType="slide" onRequestClose={() => setSel(null)}>
        <View style={s.ov}>
          <View style={s.mc}>
            <Text style={s.bigPattern}>{sel?.pattern}</Text>
            <Text style={s.bigMean}>{sel?.meaning}</Text>
            <Text style={s.expl}>{sel?.explanation}</Text>
            {sel?.example && <Text style={s.ex}>例: {sel.example}</Text>}
            <Button title="Close" variant="outline" onPress={() => setSel(null)} style={{ marginTop: spacing.xl, width: '100%' }} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const s = StyleSheet.create({
  row: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border },
  rowPressed: { borderColor: colors.primary },
  pattern: { fontSize: 20, color: colors.primary, fontWeight: '700' },
  meaning: { fontSize: 15, color: colors.textMuted, marginTop: 4 },
  empty: { textAlign: 'center', color: colors.textDim, padding: 40 },
  ov: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  mc: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.xxl, paddingBottom: 40, alignItems: 'flex-start' },
  bigPattern: { fontSize: 28, color: colors.primary, fontWeight: '700' },
  bigMean: { fontSize: 18, color: colors.textMuted, marginTop: 8 },
  expl: { fontSize: 15, color: colors.text, marginTop: 16, lineHeight: 22 },
  ex: { fontSize: 16, color: colors.yellow, marginTop: 16, fontStyle: 'italic' },
});
