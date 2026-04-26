import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, ViewStyle, TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors, fontSize, fontWeight, motion, radius, spacing } from '../../lib/theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'outline';

type Props = {
  children?: ReactNode;
  title?: string;
  onPress?: () => void;
  disabled?: boolean;
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  style?: ViewStyle | ViewStyle[];
  textStyle?: TextStyle | TextStyle[];
  isLoading?: boolean;
};

const variantStyle: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.primary, fg: '#FFFFFF' },
  secondary: { bg: colors.surface, fg: colors.text, border: colors.border },
  ghost: { bg: 'transparent', fg: colors.text, border: 'transparent' },
  outline: { bg: 'transparent', fg: colors.primary, border: colors.primary },
  danger: { bg: colors.danger, fg: '#FFFFFF' },
  success: { bg: colors.success, fg: '#0A0A12' },
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Button({
  children,
  title,
  onPress,
  disabled,
  variant = 'primary',
  size = 'md',
  fullWidth,
  style,
  textStyle,
  isLoading,
}: Props) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const v = variantStyle[variant];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const padV = size === 'sm' ? spacing.sm : size === 'lg' ? spacing.lg : spacing.md;
  const padH = size === 'sm' ? spacing.lg : size === 'lg' ? spacing.xxl : spacing.xl;
  const fSize = size === 'sm' ? fontSize.small : size === 'lg' ? fontSize.subtitle : fontSize.body;

  return (
    <AnimatedPressable
      onPressIn={() => {
        scale.value = withSpring(0.94, motion.bouncy);
        opacity.value = withTiming(0.85, { duration: 80 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, motion.bouncy);
        opacity.value = withTiming(1, { duration: 120 });
      }}
      onPress={onPress}
      disabled={disabled || isLoading}
      style={[
        styles.base,
        animatedStyle,
        {
          backgroundColor: v.bg,
          borderColor: v.border ?? 'transparent',
          borderWidth: v.border ? 1 : 0,
          paddingVertical: padV,
          paddingHorizontal: padH,
          opacity: disabled || isLoading ? 0.45 : undefined,
          alignSelf: fullWidth ? 'stretch' : 'center',
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          {
            color: v.fg,
            fontSize: fSize,
            fontWeight: fontWeight.bold as any,
          },
          textStyle,
        ]}
      >
        {isLoading ? 'Loading...' : title || children}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  label: { letterSpacing: 0.5 },
});
