import { Stack } from 'expo-router';
import { colors } from '../../../lib/theme';

export default function MoreLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '600' },
      }}
    >
      <Stack.Screen name="index" options={{ title: '⚡ More' }} />
      <Stack.Screen name="learning-path" options={{ title: '🗺️ Learning Path' }} />
      <Stack.Screen name="sessions" options={{ title: '📜 Voice History' }} />
      <Stack.Screen name="settings" options={{ title: '⚙️ Settings' }} />
    </Stack>
  );
}
