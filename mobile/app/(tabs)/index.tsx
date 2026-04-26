/**
 * HOME TAB — Duolingo-style dashboard with stats banner + 11-feature icon grid.
 * Animated mascot, bouncy tiles, streak fire.
 */
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, fontSize, fontWeight, shadow } from '../../lib/theme';
import { useDashboardSummary } from '../../lib/queries';
import { Screen, Card, IconTile, ProgressBar, Badge, Mascot, LoadingState, ErrorState } from '../../components/ui';

const FEATURES = [
  { emoji: '🅰️', label: 'Hiragana', route: '/(tabs)/learn/hiragana' },
  { emoji: '🔤', label: 'Katakana', route: '/(tabs)/learn/katakana' },
  { emoji: '🈷️', label: 'Kanji', route: '/(tabs)/learn/kanji' },
  { emoji: '📖', label: 'Vocabulary', route: '/(tabs)/learn/vocabulary' },
  { emoji: '📝', label: 'Grammar', route: '/(tabs)/learn/grammar' },
  { emoji: '🎎', label: 'Sensei', route: '/(tabs)/sensei' },
  { emoji: '🗣️', label: 'Pronunciation', route: '/(tabs)/practice/pronunciation' },
  { emoji: '📄', label: 'Past Papers', route: '/(tabs)/practice/papers' },
  { emoji: '🎯', label: 'Mock Tests', route: '/(tabs)/practice/tests' },
  { emoji: '🗺️', label: 'Path', route: '/(tabs)/more/learning-path' },
  { emoji: '⚙️', label: 'Settings', route: '/(tabs)/more/settings' },
];

export default function HomeScreen() {
  const router = useRouter();
  const { data, isLoading, error } = useDashboardSummary();

  if (isLoading) return <LoadingState message="Loading dashboard..." />;
  if (error) return <ErrorState message="Couldn't reach server" />;

  const d = data!;
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* ── Greeting + Mascot ── */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>おはよう! 🌸</Text>
            <Text style={styles.subGreeting}>Let's learn Japanese today</Text>
          </View>
          <Mascot size={72} mood="happy" />
        </View>

        {/* ── Stats Row ── */}
        <View style={styles.statsRow}>
          <StatCard emoji="🔥" value={`${d.streak_days}`} label="Streak" accent={colors.primary} />
          <StatCard emoji="⭐" value={`${d.points}`} label="Points" accent={colors.yellow} />
          <StatCard emoji="📊" value={`${d.vocabulary_mastery}%`} label="Mastery" accent={colors.green} />
        </View>

        {/* ── Progress Bar ── */}
        <Card style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Overall Progress</Text>
            <Text style={styles.progressPct}>{d.progress_percent}%</Text>
          </View>
          <ProgressBar progress={d.progress_percent / 100} color={colors.green} />
          {d.recommended_next_lesson && (
            <Text style={styles.nextLesson}>
              Up next: {d.recommended_next_lesson}
            </Text>
          )}
        </Card>

        {/* ── Badges ── */}
        {d.badges.length > 0 && (
          <View style={styles.badgeRow}>
            {d.badges.slice(0, 5).map((b) => (
              <Badge key={b} label={b} />
            ))}
          </View>
        )}

        {/* ── Feature Grid ── */}
        <Text style={styles.sectionTitle}>Explore</Text>
        <View style={styles.grid}>
          {FEATURES.map((f) => (
            <IconTile
              key={f.route}
              emoji={f.emoji}
              label={f.label}
              onPress={() => router.push(f.route as any)}
            />
          ))}
        </View>

        {/* ── Weekly Mins ── */}
        <Card style={{ marginTop: spacing.lg }}>
          <Text style={styles.weeklyLabel}>📅 This Week</Text>
          <Text style={styles.weeklyValue}>{d.weekly_study_minutes} min studied</Text>
        </Card>

        <View style={{ height: 40 }} />
      </ScrollView>
    </Screen>
  );
}

function StatCard({ emoji, value, label, accent }: { emoji: string; value: string; label: string; accent: string }) {
  return (
    <View style={[styles.statCard, { borderColor: accent }]}>
      <Text style={styles.statEmoji}>{emoji}</Text>
      <Text style={[styles.statValue, { color: accent }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingTop: spacing.xxxl + 20 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  greeting: {
    fontSize: fontSize.h2,
    fontWeight: fontWeight.bold as any,
    color: colors.text,
  },
  subGreeting: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },

  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.md,
    alignItems: 'center',
    ...shadow.card,
  },
  statEmoji: { fontSize: 24 },
  statValue: { fontSize: fontSize.title, fontWeight: fontWeight.bold as any, marginTop: 4 },
  statLabel: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },

  progressCard: { marginBottom: spacing.lg },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  progressTitle: { fontSize: fontSize.subtitle, fontWeight: fontWeight.semibold as any, color: colors.text },
  progressPct: { fontSize: fontSize.subtitle, fontWeight: fontWeight.bold as any, color: colors.green },
  nextLesson: { fontSize: fontSize.small, color: colors.textMuted, marginTop: spacing.sm },

  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },

  sectionTitle: {
    fontSize: fontSize.title,
    fontWeight: fontWeight.bold as any,
    color: colors.text,
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },

  weeklyLabel: { fontSize: fontSize.body, color: colors.textMuted },
  weeklyValue: { fontSize: fontSize.title, fontWeight: fontWeight.bold as any, color: colors.yellow, marginTop: 4 },
});
