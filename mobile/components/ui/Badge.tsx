import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

type Props = {
  label: string;
  tint?: string;
};

export function Badge({ label, tint = colors.primary }: Props) {
  return (
    <View style={[styles.badge, { borderColor: tint + '88', backgroundColor: tint + '22' }]}>
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: fontSize.caption,
    fontWeight: fontWeight.bold as any,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
