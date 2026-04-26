import { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { supabase } from '../../../lib/supabase';
import { Screen, LoadingState, ErrorState, Card } from '../../../components/ui';
import { colors, spacing, fontSize } from '../../../lib/theme';

interface Row {
  id: string;
  started_at: string;
  jlpt_level: string | null;
  character: string | null;
}

export default function SessionsScreen() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { data, error } = await supabase
          .from('voice_sessions')
          .select('id, started_at, jlpt_level, character')
          .order('started_at', { ascending: false })
          .limit(50);
        if (error) throw error;
        if (data) setRows(data as Row[]);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingState message="Loading history..." />;
  if (error) return <ErrorState message={error} />;

  return (
    <Screen scroll={false}>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <Text style={styles.date}>
              {new Date(item.started_at).toLocaleString()}
            </Text>
            <Text style={styles.topic}>
              {(item.jlpt_level ?? 'N?')} • {item.character ?? 'sensei'}
            </Text>
          </Card>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No sessions yet. Talk to sensei!
          </Text>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.md, paddingBottom: 80 },
  card: { padding: spacing.md, marginBottom: spacing.sm },
  date: { color: colors.textMuted, fontSize: 12, marginBottom: 4 },
  topic: { fontSize: 16, color: colors.text, fontWeight: '600' as any },
  empty: { textAlign: 'center', padding: 40, color: colors.textDim },
});
