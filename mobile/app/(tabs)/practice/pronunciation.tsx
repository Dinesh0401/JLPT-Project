import { useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { Audio } from 'expo-av';
import { useCheckPronunciation, useNativeAudio } from '../../../lib/queries';
import { Screen, Card, Button, Mascot } from '../../../components/ui';
import { colors, spacing, radius, fontSize, fontWeight } from '../../../lib/theme';

const WORDS = ['おはよう', 'ありがとう', 'いただきます', 'ごちそうさま', 'すみません'];

export default function PronunciationScreen() {
  const [word, setWord] = useState(WORDS[0]);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  
  const { data: audioData, isFetching: isAudioFetching } = useNativeAudio(word);
  const checkMutation = useCheckPronunciation();
  
  const soundRef = useRef<Audio.Sound | null>(null);

  const playNative = async () => {
    if (!audioData?.audio_url) return;
    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
      }
      const { sound } = await Audio.Sound.createAsync({ uri: audioData.audio_url });
      soundRef.current = sound;
      await sound.playAsync();
    } catch (e) {
      console.warn('Play error:', e);
    }
  };

  const startRec = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(recording);
      setIsRecording(true);
      checkMutation.reset();
    } catch (err) {
      console.error('Failed to start recording', err);
    }
  };

  const stopRec = async () => {
    setIsRecording(false);
    if (!recording) return;
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    if (uri) {
      submit(uri);
    }
  };

  const submit = async (uri: string) => {
    try {
      const formData = new FormData() as any;
      formData.append('target_word', word);
      formData.append('audio', {
        uri,
        name: 'pronunciation.m4a',
        type: 'audio/m4a',
      });
      await checkMutation.mutateAsync(formData);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to check pronunciation');
    }
  };

  const res = checkMutation.data;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.pickerRow}>
          {WORDS.map((w) => (
            <Button
              key={w}
              title={w}
              variant={word === w ? 'primary' : 'outline'}
              onPress={() => {
                setWord(w);
                checkMutation.reset();
              }}
              style={styles.wordPill}
            />
          ))}
        </View>

        <Card style={styles.card}>
          <Text style={styles.targetWord}>{word}</Text>
          <Button
            title="Hear Native 🔊"
            variant="outline"
            onPress={playNative}
            disabled={!audioData?.audio_url || isAudioFetching}
            style={styles.nativeBtn}
          />
        </Card>

        <View style={styles.micZone}>
          {isRecording ? (
            <Mascot size={100} mood="speaking" />
          ) : (
            <Mascot size={100} mood="happy" />
          )}
          <Button
            title={isRecording ? 'Stop Recording ⏹️' : 'Hold to Speak 🎤'}
            variant={isRecording ? 'primary' : 'outline'}
            onPressIn={startRec}
            onPressOut={stopRec}
            style={styles.micBtn}
          />
          {checkMutation.isPending && (
            <View style={{ marginTop: 16 }}>
              <ActivityIndicator color={colors.primary} />
              <Text style={{ color: colors.textMuted, marginTop: 8 }}>Analyzing...</Text>
            </View>
          )}
        </View>

        {res && (
          <Card style={styles.resCard}>
            <Text style={styles.scoreTitle}>Score: {Math.round(res.score * 100)}%</Text>
            <Text style={styles.feedback}>{res.feedback}</Text>
            {res.user_transcript && (
              <Text style={styles.transcript}>You said: "{res.user_transcript}"</Text>
            )}
            <View style={styles.phonemes}>
              {res.phoneme_scores?.map((p, i) => (
                <View key={i} style={styles.pRow}>
                  <Text style={styles.pText}>{p.phoneme}</Text>
                  <Text
                    style={[
                      styles.pScore,
                      { color: p.status === 'good' ? colors.green : p.status === 'ok' ? colors.yellow : colors.danger },
                    ]}
                  >
                    {p.status.toUpperCase()}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.md },
  pickerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.lg },
  wordPill: { paddingHorizontal: 12, paddingVertical: 6, minHeight: 32 },
  card: { alignItems: 'center', marginBottom: spacing.xl, paddingVertical: spacing.xl },
  targetWord: { fontSize: 48, fontWeight: 'bold' as any, color: colors.text, marginBottom: spacing.lg },
  nativeBtn: { width: 160 },
  micZone: { alignItems: 'center', marginBottom: spacing.xl },
  micBtn: { marginTop: spacing.xl, minWidth: 200, paddingVertical: 16 },
  resCard: { backgroundColor: colors.surfaceAlt },
  scoreTitle: { fontSize: fontSize.title, fontWeight: 'bold' as any, color: colors.green, marginBottom: spacing.md },
  feedback: { fontSize: fontSize.body, color: colors.text, marginBottom: spacing.sm },
  transcript: { fontSize: fontSize.body, color: colors.textMuted, fontStyle: 'italic', marginBottom: spacing.md },
  phonemes: { marginTop: spacing.md },
  pRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: colors.border },
  pText: { fontSize: 16, color: colors.text },
  pScore: { fontSize: 14, fontWeight: 'bold' as any },
});
