import { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, Pressable, Modal } from 'react-native';
import { useVocabulary } from '../../../lib/queries';
import { Screen, Pill, Card, Button, LoadingState, ErrorState } from '../../../components/ui';
import { colors, spacing, radius, fontSize, fontWeight, shadow } from '../../../lib/theme';

const LEVELS = ['N5', 'N4', 'N3', 'N2'];

export default function VocabularyScreen() {
  const [level, setLevel] = useState('N5');
  const [search, setSearch] = useState('');
  const { data, isLoading, error } = useVocabulary(level);
  const [sel, setSel] = useState<any>(null);

  if (isLoading) return <LoadingState message="Loading vocabulary..." />;
  if (error) return <ErrorState message="Couldn't load vocab" />;

  const items = (data?.items ?? data ?? []) as any[];
  const filtered = search
    ? items.filter((v: any) =>
        (v.word + v.reading + v.meaning_en).toLowerCase().includes(search.toLowerCase())
      )
    : items;

  return (
    <Screen scroll={false}>
      {/* Level pills */}
      <View style={s.pills}>
        {LEVELS.map((l) => (
          <Pill key={l} label={l} active={l === level} onPress={() => setLevel(l)} />
        ))}
      </View>
      {/* Search */}
      <TextInput
        style={s.search}
        placeholder="Search words..."
        placeholderTextColor={colors.textDim}
        value={search}
        onChangeText={setSearch}
      />
      <FlatList
        data={filtered}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 80 }}
        renderItem={({ item }) => (
          <Pressable style={({ pressed }) => [s.row, pressed && s.rowPressed]} onPress={() => setSel(item)}>
            <Text style={s.word}>{item.word}</Text>
            <Text style={s.reading}>{item.reading}</Text>
            <Text style={s.meaning} numberOfLines={1}>{item.meaning_en}</Text>
          </Pressable>
        )}
        ListEmptyComponent={<Text style={s.empty}>No words found</Text>}
      />
      <Modal visible={!!sel} transparent animationType="slide" onRequestClose={() => setSel(null)}>
        <View style={s.ov}>
          <View style={s.mc}>
            <Text style={s.bigWord}>{sel?.word}</Text>
            <Text style={s.bigRead}>{sel?.reading}</Text>
            <Text style={s.bigMean}>{sel?.meaning_en}</Text>
            {sel?.example_sentence && <Text style={s.ex}>例: {sel.example_sentence}</Text>}
            {sel?.part_of_speech && <Text style={s.pos}>{sel.part_of_speech}</Text>}
            <Button title="Close" variant="outline" onPress={() => setSel(null)} style={{ marginTop: 16 }} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const s = StyleSheet.create({
  pills: { flexDirection: 'row', gap: 8, padding: spacing.md, paddingBottom: 0 },
  search: { backgroundColor: colors.surface, color: colors.text, borderRadius: radius.md, padding: 12, margin: spacing.md, marginTop: spacing.sm, borderWidth: 1, borderColor: colors.border },
  row: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border },
  rowPressed: { borderColor: colors.primary },
  word: { fontSize: 20, color: colors.text, fontWeight: '700' },
  reading: { fontSize: 14, color: colors.blue, marginTop: 2 },
  meaning: { fontSize: 14, color: colors.textMuted, marginTop: 4 },
  empty: { textAlign: 'center', color: colors.textDim, padding: 40 },
  ov: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  mc: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.xxl, paddingBottom: 40, alignItems: 'center' },
  bigWord: { fontSize: 44, color: colors.text, fontWeight: '700' },
  bigRead: { fontSize: 22, color: colors.blue, marginTop: 8 },
  bigMean: { fontSize: 18, color: colors.textMuted, marginTop: 8 },
  ex: { fontSize: 15, color: colors.text, marginTop: 12 },
  pos: { fontSize: 13, color: colors.purple, marginTop: 8, fontStyle: 'italic' },
});
