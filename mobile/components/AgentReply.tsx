import { View, Text, StyleSheet } from 'react-native';

export function AgentReply({
  jp,
  reading,
  tanglish,
  correction,
}: {
  jp: string;
  reading: string;
  tanglish: string;
  correction: string | null;
}) {
  if (!jp) return null;
  return (
    <View style={styles.box}>
      <Text style={styles.label}>先生</Text>
      <Text style={styles.jp}>{jp}</Text>
      {reading ? <Text style={styles.rd}>{reading}</Text> : null}
      {tanglish ? <Text style={styles.tn}>{tanglish}</Text> : null}
      {correction ? <Text style={styles.cr}>⚠ {correction}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    padding: 12,
    backgroundColor: '#fff3e0',
    borderRadius: 8,
    margin: 8,
  },
  label: { fontSize: 12, color: '#c2185b' },
  jp: { fontSize: 20, marginTop: 2 },
  rd: { fontSize: 14, color: '#666', marginTop: 2 },
  tn: { fontSize: 14, color: '#555', marginTop: 6, fontStyle: 'italic' },
  cr: { fontSize: 14, color: '#b71c1c', marginTop: 6 },
});
