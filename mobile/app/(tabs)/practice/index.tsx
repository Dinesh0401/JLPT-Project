/**
 * PRACTICE HUB — list of practice activities.
 */
import { useRouter } from 'expo-router';
import { Screen, ListRow } from '../../../components/ui';

const CATEGORIES = [
  { emoji: '🗣️', title: 'Pronunciation', subtitle: 'Check your speaking accuracy', route: 'pronunciation' },
  { emoji: '📄', title: 'Past Papers', subtitle: 'Real JLPT exam questions', route: 'papers' },
  { emoji: '🎯', title: 'Mock Tests', subtitle: 'Generate custom practice tests', route: 'tests' },
];

export default function PracticeHub() {
  const router = useRouter();

  return (
    <Screen>
      {CATEGORIES.map((cat) => (
        <ListRow
          key={cat.route}
          emoji={cat.emoji}
          title={cat.title}
          subtitle={cat.subtitle}
          onPress={() => router.push(`/(tabs)/practice/${cat.route}` as any)}
        />
      ))}
    </Screen>
  );
}
