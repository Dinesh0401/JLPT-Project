import { Pressable, Text, StyleSheet } from 'react-native';

export function MicButton({
  recording,
  onStart,
  onStop,
}: {
  recording: boolean;
  onStart: () => void;
  onStop: () => void;
}) {
  return (
    <Pressable
      style={[styles.btn, recording && styles.btnRec]}
      onPressIn={onStart}
      onPressOut={onStop}
    >
      <Text style={styles.icon}>{recording ? '■' : '🎤'}</Text>
      <Text style={styles.label}>
        {recording ? 'Release to send' : 'Hold to talk'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: '#e91e63',
    padding: 20,
    borderRadius: 100,
    alignItems: 'center',
    margin: 16,
  },
  btnRec: { backgroundColor: '#b71c1c' },
  icon: { color: '#fff', fontSize: 36 },
  label: { color: '#fff', marginTop: 4, fontWeight: '600' },
});
