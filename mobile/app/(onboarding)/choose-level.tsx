import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useSettings, JLPT } from '../../hooks/useSettings';

const LEVELS: { id: JLPT; desc: string }[] = [
  { id: 'N5', desc: 'Beginner — basic grammar & ~800 words' },
  { id: 'N4', desc: 'Elementary — everyday conversation' },
  { id: 'N3', desc: 'Intermediate — real-world reading' },
  { id: 'N2', desc: 'Upper-Intermediate — news, work' },
  { id: 'N1', desc: 'Advanced — literature, academic' },
];

export default function ChooseLevel() {
  const set = useSettings((s) => s.set);
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Your JLPT target?</Text>
      <Text style={styles.sub}>
        Sensei will adapt her vocabulary and grammar to this level.
      </Text>
      {LEVELS.map((lvl) => (
        <Pressable
          key={lvl.id}
          style={styles.card}
          onPress={() => {
            set({ level: lvl.id });
            router.push('/(onboarding)/choose-sensei');
          }}
        >
          <Text style={styles.cardTitle}>{lvl.id}</Text>
          <Text style={styles.cardSub}>{lvl.desc}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, gap: 10 },
  title: { fontSize: 22, fontWeight: '700' },
  sub: { color: '#666', marginBottom: 12 },
  card: {
    padding: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
  },
  cardTitle: { fontSize: 18, fontWeight: '600' },
  cardSub: { color: '#666', marginTop: 4 },
});
