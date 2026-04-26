import { Redirect } from 'expo-router';
import { useSettings } from '../hooks/useSettings';
import { useAuthStore } from '../hooks/useAuth';

export default function Index() {
  const { session, loading } = useAuthStore();
  const onboarded = useSettings((s) => s.onboarded);

  if (loading) return null; // loading screen

  if (!session) return <Redirect href="/(auth)/login" />;
  if (!onboarded) return <Redirect href="/(onboarding)/choose-level" />;
  return <Redirect href="/(tabs)" />;
}
