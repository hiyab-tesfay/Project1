import { forwardRef } from 'react';
import { Pressable, PressableProps, StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing, typography } from '@/constants/theme';

type FeatureCardProps = PressableProps & {
  number: string;
  title: string;
  description: string;
};

export const FeatureCard = forwardRef<View, FeatureCardProps>(function FeatureCard(
  { number, title, description, ...pressableProps },
  ref,
) {
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      {...pressableProps}
    >
      <Text style={styles.number}>{number}</Text>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <Text accessibilityElementsHidden style={styles.arrow}>
        →
      </Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 88,
    padding: spacing.md,
  },
  pressed: { opacity: 0.72, transform: [{ scale: 0.99 }] },
  number: { ...typography.eyebrow, color: colors.primary, width: 28 },
  copy: { flex: 1, gap: spacing.xs },
  title: { ...typography.label, color: colors.text },
  description: { ...typography.caption, color: colors.textMuted },
  arrow: { color: colors.primary, fontSize: 24 },
});

