import { View, Text, StyleSheet } from 'react-native';

export function LiveTranscript({
  text,
  reading,
}: {
  text: string;
  reading: string;
}) {
  if (!text) return null;
  return (
    <View style={styles.box}>
      <Text style={styles.label}>You</Text>
      <Text style={styles.jp}>{text}</Text>
      {reading ? <Text style={styles.rd}>{reading}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    padding: 12,
    backgroundColor: '#f3f3f3',
    borderRadius: 8,
    margin: 8,
  },
  label: { fontSize: 12, color: '#999' },
  jp: { fontSize: 18, marginTop: 2 },
  rd: { fontSize: 14, color: '#666', marginTop: 2 },
});
