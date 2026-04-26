import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { colors, fontSize, fontWeight, motion, radius, spacing } from '../../lib/theme';

type Props = {
  emoji: string;
  label: string;
  tint?: string;
  onPress?: () => void;
  style?: ViewStyle;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function IconTile({ emoji, label, tint = colors.primary, onPress, style }: Props) {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }],
  }));

  return (
    <AnimatedPressable
      onPressIn={() => {
        scale.value = withSpring(0.92, motion.bouncy);
        rotate.value = withSpring(-4, motion.bouncy);
      }}
      onPressOut={() => {
        scale.value = withSpring(1, motion.bouncy);
        rotate.value = withSpring(0, motion.bouncy);
      }}
      onPress={onPress}
      style={[styles.tile, { borderColor: tint + '55' }, animatedStyle, style]}
    >
      <Animated.View style={[styles.emojiWrap, { backgroundColor: tint + '22' }]}>
        <Text style={styles.emoji}>{emoji}</Text>
      </Animated.View>
      <Text style={styles.label}>{label}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: 86,
    height: 104,
  },
  emojiWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  emoji: { fontSize: 26 },
  label: {
    color: colors.text,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.semibold as any,
    textAlign: 'center',
  },
});
