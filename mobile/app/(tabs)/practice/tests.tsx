import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useGeneratePracticeTest, useSubmitPracticeTest } from '../../../lib/queries';
import { Screen, Card, Button, Pill } from '../../../components/ui';
import { colors, spacing, fontSize } from '../../../lib/theme';
import type { PracticeTest } from '../../../lib/types';

export default function MockTestsScreen() {
  const [level, setLevel] = useState('N5');
  const [section, setSection] = useState('vocabulary');
  const [test, setTest] = useState<PracticeTest | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});

  const genMut = useGeneratePracticeTest();
  const subMut = useSubmitPracticeTest();

  const handleGen = async () => {
    try {
      setAnswers({});
      const res = await genMut.mutateAsync({ jlpt_level: level, number_of_questions: 5, section });
      setTest(res);
    } catch (e) {
      Alert.alert('Error', 'Could not generate test');
    }
  };

  const submit = async () => {
    if (!test) return;
    try {
      const payload = {
        attemptId: test.attempt_id,
        answers: Object.entries(answers).map(([id, ans]) => ({
          question_id: Number(id),
          selected_answer: ans,
        })),
      };
      const res = await subMut.mutateAsync(payload);
      Alert.alert('Test Complete', `Score: ${res.score}/${res.total_questions}`);
      setTest(null); // Reset after submit
    } catch (e) {
      Alert.alert('Error', 'Failed to submit test');
    }
  };

  if (test) {
    return (
      <Screen>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.testHeader}>Mock Test • {level} {section}</Text>
          {test.questions.map((q, i) => (
            <Card key={q.id} style={styles.qCard}>
              <Text style={styles.qNum}>Question {i + 1}</Text>
              <Text style={styles.qText}>{q.question}</Text>
              <View style={styles.options}>
                {Object.entries(q.options).map(([letter, text]) => {
                  const isSelected = answers[q.id] === letter;
                  return (
                    <Button
                      key={letter}
                      title={`${letter}. ${text}`}
                      variant={isSelected ? 'primary' : 'outline'}
                      onPress={() => setAnswers(prev => ({ ...prev, [q.id]: letter }))}
                      style={[styles.optBtn, isSelected && styles.optBtnSelected]}
                      textStyle={isSelected ? styles.optTextSelected : styles.optText}
                    />
                  );
                })}
              </View>
            </Card>
          ))}
          <Button title="Finish Test" onPress={submit} isLoading={subMut.isPending} style={styles.submitBtn} />
          <Button title="Cancel" variant="ghost" onPress={() => setTest(null)} style={{ marginTop: 8 }} />
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.configCard}>
          <Text style={styles.cfgTitle}>Generate Mock Test</Text>
          
          <Text style={styles.cfgLabel}>JLPT Level</Text>
          <View style={styles.row}>
            {['N5', 'N4', 'N3'].map(l => (
              <Pill key={l} label={l} active={level === l} onPress={() => setLevel(l)} />
            ))}
          </View>

          <Text style={[styles.cfgLabel, { marginTop: spacing.md }]}>Section</Text>
          <View style={styles.row}>
            {['vocabulary', 'grammar'].map(s => (
              <Pill key={s} label={s} active={section === s} onPress={() => setSection(s)} />
            ))}
          </View>

          <Button
            title="Start Test"
            onPress={handleGen}
            isLoading={genMut.isPending}
            style={{ marginTop: spacing.xl }}
          />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.md, paddingBottom: 60 },
  configCard: { padding: spacing.xl },
  cfgTitle: { fontSize: fontSize.h2, fontWeight: 'bold' as any, color: colors.text, marginBottom: spacing.xl },
  cfgLabel: { fontSize: fontSize.body, color: colors.textMuted, marginBottom: spacing.sm },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  
  testHeader: { fontSize: fontSize.title, fontWeight: 'bold' as any, color: colors.text, marginBottom: spacing.lg, textAlign: 'center' },
  qCard: { marginBottom: spacing.lg, padding: spacing.lg },
  qNum: { fontSize: fontSize.small, color: colors.textMuted, marginBottom: spacing.sm },
  qText: { fontSize: fontSize.subtitle, color: colors.text, fontWeight: '600' as any, marginBottom: spacing.md },
  options: { gap: spacing.sm },
  optBtn: { justifyContent: 'flex-start', paddingHorizontal: spacing.md, backgroundColor: 'transparent' },
  optBtnSelected: { backgroundColor: colors.primarySoft },
  optText: { color: colors.text },
  optTextSelected: { color: colors.primary },
  submitBtn: { marginTop: spacing.lg },
});
