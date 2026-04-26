/**
 * MORE HUB — list of additional features.
 */
import { useRouter } from 'expo-router';
import { Screen, ListRow } from '../../../components/ui';

const CATEGORIES = [
  { emoji: '🗺️', title: 'Learning Path', subtitle: 'Guided curriculum', route: 'learning-path' },
  { emoji: '📜', title: 'Voice History', subtitle: 'Past conversations with Sensei', route: 'sessions' },
  { emoji: '⚙️', title: 'Settings', subtitle: 'App configuration', route: 'settings' },
];

export default function MoreHub() {
  const router = useRouter();

  return (
    <Screen>
      {CATEGORIES.map((cat) => (
        <ListRow
          key={cat.route}
          emoji={cat.emoji}
          title={cat.title}
          subtitle={cat.subtitle}
          onPress={() => router.push(`/(tabs)/more/${cat.route}` as any)}
        />
      ))}
    </Screen>
  );
}
