/**
 * LEARN HUB — list of learning categories with progress indicators.
 */
import { StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, ListRow } from '../../../components/ui';
import { useDashboardSummary } from '../../../lib/queries';
import { colors, spacing, fontSize, fontWeight } from '../../../lib/theme';

const CATEGORIES = [
  { emoji: '🅰️', title: 'Hiragana', subtitle: '46 basic characters', route: 'hiragana' },
  { emoji: '🔤', title: 'Katakana', subtitle: '46 basic characters', route: 'katakana' },
  { emoji: '🈷️', title: 'Kanji', subtitle: 'N5 essential kanji', route: 'kanji' },
  { emoji: '📖', title: 'Vocabulary', subtitle: 'N5 word bank', route: 'vocabulary' },
  { emoji: '📝', title: 'Grammar', subtitle: 'N5 grammar patterns', route: 'grammar' },
];

export default function LearnHub() {
  const router = useRouter();

  return (
    <Screen>
      {CATEGORIES.map((cat) => (
        <ListRow
          key={cat.route}
          emoji={cat.emoji}
          title={cat.title}
          subtitle={cat.subtitle}
          onPress={() => router.push(`/(tabs)/learn/${cat.route}` as any)}
        />
      ))}
    </Screen>
  );
}
