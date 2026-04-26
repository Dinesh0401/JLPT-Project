import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { colors, fontSize, fontWeight, motion, radius, spacing } from '../../lib/theme';

type Props = {
  title: string;
  subtitle?: string;
  emoji?: string;
  right?: ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function ListRow({ title, subtitle, emoji, right, onPress, style }: Props) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <AnimatedPressable
      onPressIn={() => {
        scale.value = withSpring(0.97, motion.bouncy);
      }}
      onPressOut={() => {
        scale.value = withSpring(1, motion.bouncy);
      }}
      onPress={onPress}
      style={[styles.row, animatedStyle, style]}
    >
      {emoji && (
        <View style={styles.emojiWrap}>
          <Text style={styles.emoji}>{emoji}</Text>
        </View>
      )}
      <View style={styles.body}>
        <Text style={styles.title}>{title}</Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {right}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  emojiWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 22 },
  body: { flex: 1, minWidth: 0 },
  title: {
    color: colors.text,
    fontSize: fontSize.subtitle,
    fontWeight: fontWeight.semibold as any,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.small,
    marginTop: 2,
  },
});
