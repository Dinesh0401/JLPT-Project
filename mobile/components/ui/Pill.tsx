import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { colors, fontSize, fontWeight, motion, radius, spacing } from '../../lib/theme';

type Props = {
  label: string;
  active?: boolean;
  onPress?: () => void;
  tint?: string;
  style?: ViewStyle;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Pill({ label, active, onPress, tint = colors.primary, style }: Props) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <AnimatedPressable
      onPressIn={() => (scale.value = withSpring(0.93, motion.bouncy))}
      onPressOut={() => (scale.value = withSpring(1, motion.bouncy))}
      onPress={onPress}
      style={[
        styles.pill,
        active && { backgroundColor: tint + '33', borderColor: tint },
        animatedStyle,
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: active ? tint : colors.textMuted },
        ]}
      >
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: fontSize.small,
    fontWeight: fontWeight.semibold as any,
  },
});
