import { Stack } from 'expo-router';
import { colors } from '../../../lib/theme';

export default function LearnLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '600' },
      }}
    >
      <Stack.Screen name="index" options={{ title: '📚 Learn' }} />
      <Stack.Screen name="hiragana" options={{ title: 'ひらがな Hiragana' }} />
      <Stack.Screen name="katakana" options={{ title: 'カタカナ Katakana' }} />
      <Stack.Screen name="kanji" options={{ title: '漢字 Kanji' }} />
      <Stack.Screen name="vocabulary" options={{ title: '📖 Vocabulary' }} />
      <Stack.Screen name="grammar" options={{ title: '📝 N5 Grammar' }} />
    </Stack>
  );
}
