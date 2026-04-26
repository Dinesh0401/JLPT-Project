import { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { useSettings } from '../../hooks/useSettings';
import { Sensei } from '../../components/Sensei';
import { nextSenseiState, SenseiState } from '../../lib/senseiState';

interface Question {
  id: string;
  prompt_jp: string;
  choices: string[];
  correct_index: number;
  explanation?: string;
}

const FALLBACK_QUESTIONS: Question[] = [
  {
    id: 'q1',
    prompt_jp: '「本」の読み方は？',
    choices: ['ほん', 'ぼん', 'もと', 'ひ'],
    correct_index: 0,
    explanation: '本 (ほん) means book.',
  },
  {
    id: 'q2',
    prompt_jp: 'わたし __ がくせい です。',
    choices: ['が', 'は', 'を', 'に'],
    correct_index: 1,
    explanation: 'は marks the topic.',
  },
  {
    id: 'q3',
    prompt_jp: '「水」の意味は？',
    choices: ['fire', 'water', 'wind', 'tree'],
    correct_index: 1,
  },
];

export default function JlptScreen() {
  const { backendHttp, level } = useSettings();
  const [q, setQ] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);
  const [picked, setPicked] = useState<number | null>(null);
  const [sensei, setSensei] = useState<SenseiState>('idle');
  const [fallbackIdx, setFallbackIdx] = useState(0);

  const load = async () => {
    setLoading(true);
    setPicked(null);
    setSensei('idle');
    try {
      const r = await fetch(
        `${backendHttp}/jlpt/practice?level=${level}&section=vocabulary&limit=1`,
      );
      if (!r.ok) throw new Error('not ok');
      const data = await r.json();
      const item = Array.isArray(data) ? data[0] : data;
      const opts = item?.options ?? {};
      const choices = Array.isArray(item.choices)
        ? item.choices
        : Object.values(opts);
      setQ({
        id: String(item.id ?? Date.now()),
        prompt_jp: item.question ?? item.prompt_jp ?? '…',
        choices: choices.length ? choices : ['?', '?', '?', '?'],
        correct_index: item.correct_index ?? indexFromLetter(item.correct_answer) ?? 0,
        explanation: item.explanation,
      });
    } catch {
      const fq = FALLBACK_QUESTIONS[fallbackIdx % FALLBACK_QUESTIONS.length];
      setQ(fq);
      setFallbackIdx((i) => i + 1);
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [level]);

  const pick = (i: number) => {
    if (!q || picked !== null) return;
    setPicked(i);
    setSensei((s) =>
      nextSenseiState(s, {
        type: i === q.correct_index ? 'correct_answer' : 'wrong_answer',
      }),
    );
  };

  return (
    <SafeAreaView style={styles.wrap}>
      <View style={{ flex: 0.4 }}>
        <Sensei state={sensei} />
      </View>
      <View style={{ flex: 0.6, padding: 16 }}>
        {loading ? (
          <ActivityIndicator />
        ) : q ? (
          <>
            <Text style={styles.level}>
              {level} • {fallbackIdx > 0 ? 'offline' : 'online'}
            </Text>
            <Text style={styles.prompt}>{q.prompt_jp}</Text>
            {q.choices.map((c, i) => {
              const chosen = picked === i;
              const correct = picked !== null && i === q.correct_index;
              const wrong = chosen && !correct;
              return (
                <Pressable
                  key={i}
                  onPress={() => pick(i)}
                  style={[
                    styles.choice,
                    chosen && styles.chosen,
                    correct && styles.correct,
                    wrong && styles.wrong,
                  ]}
                >
                  <Text style={styles.choiceText}>{c}</Text>
                </Pressable>
              );
            })}
            {picked !== null && q.explanation ? (
              <Text style={styles.explain}>💡 {q.explanation}</Text>
            ) : null}
            {picked !== null && (
              <Pressable style={styles.next} onPress={load}>
                <Text style={styles.nextText}>Next question →</Text>
              </Pressable>
            )}
          </>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

function indexFromLetter(letter: string | undefined): number | null {
  if (!letter) return null;
  const idx = 'ABCD'.indexOf(letter.toUpperCase());
  return idx >= 0 ? idx : null;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#fff' },
  level: { color: '#999', fontSize: 12, marginBottom: 4 },
  prompt: { fontSize: 22, marginBottom: 16, fontWeight: '600' },
  choice: {
    padding: 14,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 8,
  },
  chosen: { borderColor: '#e91e63' },
  correct: { backgroundColor: '#c8e6c9', borderColor: '#2e7d32' },
  wrong: { backgroundColor: '#ffcdd2', borderColor: '#b71c1c' },
  choiceText: { fontSize: 18 },
  explain: { marginTop: 12, color: '#555', fontStyle: 'italic' },
  next: {
    marginTop: 16,
    backgroundColor: '#e91e63',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  nextText: { color: '#fff', fontWeight: '700' },
});
