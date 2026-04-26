import { ReactNode } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, shadow, spacing } from '../../lib/theme';

type Props = {
  children: ReactNode;
  style?: ViewStyle | ViewStyle[];
  surface?: 'default' | 'alt';
  glow?: boolean;
};

export function Card({ children, style, surface = 'default', glow }: Props) {
  return (
    <View
      style={[
        styles.card,
        surface === 'alt' && styles.cardAlt,
        glow && shadow.glow,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  cardAlt: { backgroundColor: colors.surfaceAlt },
});
