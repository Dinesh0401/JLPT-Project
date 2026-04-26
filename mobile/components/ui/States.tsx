import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, fontWeight, spacing } from '../../lib/theme';
import { Button } from './Button';
import { Mascot } from './Mascot';

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  title,
  message,
  emoji = '🦊',
}: {
  title: string;
  message?: string;
  emoji?: string;
}) {
  return (
    <View style={styles.center}>
      <Mascot emoji={emoji} size={92} />
      <Text style={styles.title}>{title}</Text>
      {message && <Text style={styles.message}>{message}</Text>}
    </View>
  );
}

export function ErrorState({
  message = 'Something went wrong',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.center}>
      <Mascot emoji="😿" size={92} />
      <Text style={styles.title}>Oops</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry && (
        <View style={{ marginTop: spacing.lg }}>
          <Button onPress={onRetry} size="md">
            Try again
          </Button>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.sm,
  },
  label: {
    color: colors.textMuted,
    fontSize: fontSize.small,
    marginTop: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.title,
    fontWeight: fontWeight.bold as any,
    marginTop: spacing.md,
  },
  message: {
    color: colors.textMuted,
    fontSize: fontSize.body,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
});
