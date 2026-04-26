import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useSettings, Character } from '../../hooks/useSettings';

const OPTIONS: {
  id: Character;
  emoji: string;
  name: string;
  vibe: string;
  voiceId: number;
}[] = [
  {
    id: 'kawaii',
    emoji: '😊',
    name: 'Kawaii Sensei',
    vibe: 'Cheerful. Lots of 頑張って！',
    voiceId: 2,
  },
  {
    id: 'strict',
    emoji: '🧐',
    name: 'Strict Sensei',
    vibe: 'Firm. Fixes every mistake.',
    voiceId: 11,
  },
  {
    id: 'shiba',
    emoji: '🐕',
    name: 'Shiba Mascot',
    vibe: 'Short, playful, barks encouragement.',
    voiceId: 8,
  },
];

export default function ChooseSensei() {
  const { set, completeOnboarding } = useSettings();
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Pick your sensei</Text>
      {OPTIONS.map((o) => (
        <Pressable
          key={o.id}
          style={styles.card}
          onPress={() => {
            set({ character: o.id, voiceId: o.voiceId });
            completeOnboarding();
            router.replace('/(tabs)/agent');
          }}
        >
          <Text style={styles.emoji}>{o.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{o.name}</Text>
            <Text style={styles.cardSub}>{o.vibe}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, gap: 12 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  card: {
    padding: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  emoji: { fontSize: 40 },
  cardTitle: { fontSize: 18, fontWeight: '600' },
  cardSub: { color: '#666', marginTop: 4 },
});
