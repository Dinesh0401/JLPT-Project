import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useExamPapers, useSubmitExamPaper } from '../../../lib/queries';
import { Screen, Card, Button, LoadingState, ErrorState, Pill } from '../../../components/ui';
import { colors, spacing, fontSize } from '../../../lib/theme';

export default function PastPapersScreen() {
  const [year, setYear] = useState<number | undefined>(undefined);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const { data, isLoading, error } = useExamPapers(year ? { year } : undefined);
  const submitMut = useSubmitExamPaper();

  if (isLoading) return <LoadingState message="Loading past papers..." />;
  if (error) return <ErrorState message="Failed to load papers" />;

  const papers = data ?? [];

  const handlePick = (paperId: number, option: string) => {
    setAnswers((prev) => ({ ...prev, [paperId]: option }));
  };

  const submit = async () => {
    try {
      const payload = {
        paper_ids: papers.map((p) => p.id),
        answers: Object.entries(answers).map(([id, ans]) => ({
          paper_id: Number(id),
          selected_answer: ans,
        })),
      };
      const res = await submitMut.mutateAsync(payload);
      Alert.alert('Score', `You scored ${res.score} out of ${res.total_questions}`);
    } catch (e: any) {
      Alert.alert('Error', 'Failed to submit exam attempt.');
    }
  };

  return (
    <Screen>
      <View style={styles.filters}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Pill label="All Years" active={!year} onPress={() => setYear(undefined)} />
          {[2023, 2022, 2021].map((y) => (
            <Pill key={y} label={`${y}`} active={year === y} onPress={() => setYear(y)} />
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {papers.length === 0 ? (
          <Text style={styles.empty}>No papers found for this selection.</Text>
        ) : (
          papers.map((p, i) => (
            <Card key={p.id} style={styles.qCard}>
              <Text style={styles.qNum}>Question {i + 1}</Text>
              <Text style={styles.qText}>{p.question}</Text>
              <View style={styles.options}>
                {Object.entries(p.options).map(([letter, text]) => {
                  const isSelected = answers[p.id] === letter;
                  return (
                    <Button
                      key={letter}
                      title={`${letter}. ${text}`}
                      variant={isSelected ? 'primary' : 'outline'}
                      onPress={() => handlePick(p.id, letter)}
                      style={[styles.optBtn, isSelected && styles.optBtnSelected]}
                      textStyle={isSelected ? styles.optTextSelected : styles.optText}
                    />
                  );
                })}
              </View>
            </Card>
          ))
        )}
        
        {papers.length > 0 && (
          <Button
            title="Submit Answers"
            onPress={submit}
            isLoading={submitMut.isPending}
            style={styles.submitBtn}
          />
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  scroll: { padding: spacing.md, paddingBottom: 60 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
  qCard: { marginBottom: spacing.lg, padding: spacing.lg },
  qNum: { fontSize: fontSize.small, color: colors.textMuted, marginBottom: spacing.sm },
  qText: { fontSize: fontSize.subtitle, color: colors.text, fontWeight: '600' as any, marginBottom: spacing.md },
  options: { gap: spacing.sm },
  optBtn: { justifyContent: 'flex-start', paddingHorizontal: spacing.md, backgroundColor: 'transparent' },
  optBtnSelected: { backgroundColor: colors.primarySoft },
  optText: { color: colors.text },
  optTextSelected: { color: colors.primary },
  submitBtn: { marginTop: spacing.md },
});
