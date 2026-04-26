import { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { supabase } from '../../lib/supabase';

interface Row {
  id: string;
  started_at: string;
  jlpt_level: string | null;
  character: string | null;
}

export default function Sessions() {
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

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.date}>
              {new Date(item.started_at).toLocaleString()}
            </Text>
            <Text style={styles.topic}>
              {(item.jlpt_level ?? 'N?')} • {item.character ?? 'sensei'}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {error
              ? `Couldn't load sessions: ${error}`
              : 'No sessions yet. Talk to sensei!'}
          </Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  list: { padding: 12 },
  row: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  date: { color: '#888', fontSize: 12 },
  topic: { fontSize: 16 },
  empty: { textAlign: 'center', padding: 40, color: '#999' },
});
