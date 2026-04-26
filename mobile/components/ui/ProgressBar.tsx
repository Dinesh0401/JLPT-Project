import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { colors, motion, radius } from '../../lib/theme';

type Props = {
  value: number;
  height?: number;
  tint?: string;
};

export function ProgressBar({ value, height = 10, tint = colors.success }: Props) {
  const pct = useSharedValue(0);

  useEffect(() => {
    const clamped = Math.max(0, Math.min(100, value));
    pct.value = withSpring(clamped, motion.gentle);
  }, [value, pct]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${pct.value}%`,
  }));

  return (
    <View style={[styles.track, { height, borderRadius: height }]}>
      <Animated.View
        style={[styles.fill, animatedStyle, { backgroundColor: tint, borderRadius: height }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
    borderRadius: radius.pill,
  },
  fill: {
    height: '100%',
  },
});
