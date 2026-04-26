import { Stack } from 'expo-router';
import { colors } from '../../../lib/theme';

export default function PracticeLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '600' },
      }}
    >
      <Stack.Screen name="index" options={{ title: '✍️ Practice' }} />
      <Stack.Screen name="pronunciation" options={{ title: '🗣️ Pronunciation' }} />
      <Stack.Screen name="papers" options={{ title: '📄 Past Papers' }} />
      <Stack.Screen name="tests" options={{ title: '🎯 Mock Tests' }} />
    </Stack>
  );
}
