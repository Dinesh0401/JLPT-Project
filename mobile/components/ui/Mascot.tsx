import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, motion, radius } from '../../lib/theme';

type Props = {
  emoji?: string;
  size?: number;
  bouncing?: boolean;
};

/**
 * Cute round avatar that gently bobs in place.
 * Default emoji is 🦊 (Sensei mascot).
 */
export function Mascot({ emoji = '🦊', size = 64, bouncing = true }: Props) {
  const offsetY = useSharedValue(0);
  const tilt = useSharedValue(0);

  useEffect(() => {
    if (!bouncing) return;
    offsetY.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 900, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    tilt.value = withDelay(
      300,
      withRepeat(
        withSequence(
          withTiming(4, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
          withTiming(-4, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        true,
      ),
    );
  }, [bouncing, offsetY, tilt]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offsetY.value }, { rotate: `${tilt.value}deg` }],
  }));

  return (
    <Animated.View
      style={[
        styles.bubble,
        { width: size, height: size, borderRadius: size / 2 },
        animatedStyle,
      ]}
    >
      <Text style={{ fontSize: size * 0.55 }}>{emoji}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primary + '88',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
});
