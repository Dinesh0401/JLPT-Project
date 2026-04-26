import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLearningPath } from '../../../lib/queries';
import { Screen, Card, ProgressBar, LoadingState, ErrorState } from '../../../components/ui';
import { colors, spacing, radius, fontSize } from '../../../lib/theme';

export default function LearningPathScreen() {
  const { data, isLoading, error } = useLearningPath();

  if (isLoading) return <LoadingState message="Loading curriculum..." />;
  if (error) return <ErrorState message="Failed to load learning path" />;

  const d = data!;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.headerCard}>
          <Text style={styles.title}>Your Progress</Text>
          <View style={styles.progressRow}>
            <Text style={styles.pct}>{d.progress_percent}%</Text>
            <Text style={styles.modules}>{d.completed_modules} / {d.modules.length} modules</Text>
          </View>
          <ProgressBar progress={d.progress_percent / 100} color={colors.primary} />
          {d.next_lesson_title && (
            <Text style={styles.nextLesson}>Next up: {d.next_lesson_title}</Text>
          )}
        </Card>

        {d.modules.map((m, i) => (
          <View key={m.slug} style={styles.modWrap}>
            <View style={styles.timeline}>
              <View style={[styles.dot, m.status === 'completed' && styles.dotDone, m.status === 'in_progress' && styles.dotActive]} />
              {i < d.modules.length - 1 && <View style={[styles.line, (m.status === 'completed') && styles.lineDone]} />}
            </View>
            <Card style={styles.modCard}>
              <Text style={styles.modName}>{m.name}</Text>
              <Text style={styles.modDesc}>{m.description}</Text>
              <View style={styles.modMeta}>
                <Text style={styles.modTime}>⏳ {m.estimated_minutes} min</Text>
                {m.status !== 'not_started' && (
                  <Text style={[styles.modStatus, m.status === 'completed' ? { color: colors.green } : { color: colors.yellow }]}>
                    {m.status === 'completed' ? 'Done' : 'In Progress'}
                  </Text>
                )}
              </View>
            </Card>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.md, paddingBottom: 60 },
  headerCard: { marginBottom: spacing.xl, padding: spacing.lg },
  title: { fontSize: fontSize.h2, fontWeight: 'bold' as any, color: colors.text, marginBottom: spacing.sm },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: spacing.sm },
  pct: { fontSize: 24, fontWeight: 'bold' as any, color: colors.primary },
  modules: { fontSize: fontSize.small, color: colors.textMuted },
  nextLesson: { fontSize: fontSize.body, color: colors.yellow, marginTop: spacing.md },
  
  modWrap: { flexDirection: 'row', marginBottom: spacing.md },
  timeline: { width: 30, alignItems: 'center' },
  dot: { width: 16, height: 16, borderRadius: 8, backgroundColor: colors.surfaceAlt, borderWidth: 2, borderColor: colors.border, zIndex: 2 },
  dotActive: { borderColor: colors.yellow, backgroundColor: colors.yellow },
  dotDone: { borderColor: colors.green, backgroundColor: colors.green },
  line: { width: 2, flex: 1, backgroundColor: colors.border, marginTop: -4, marginBottom: -12, zIndex: 1 },
  lineDone: { backgroundColor: colors.green },
  
  modCard: { flex: 1, marginLeft: spacing.sm, padding: spacing.md },
  modName: { fontSize: fontSize.subtitle, fontWeight: 'bold' as any, color: colors.text, marginBottom: 4 },
  modDesc: { fontSize: fontSize.small, color: colors.textMuted, marginBottom: 8 },
  modMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  modTime: { fontSize: 12, color: colors.textDim },
  modStatus: { fontSize: 12, fontWeight: 'bold' as any },
});
