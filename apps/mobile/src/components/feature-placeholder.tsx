import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { colors, radii, spacing, typography } from '@/constants/theme';

type FeaturePlaceholderProps = {
  day: string;
  title: string;
  description: string;
  learn: string;
};

export function FeaturePlaceholder({ day, title, description, learn }: FeaturePlaceholderProps) {
  return (
    <Screen>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>{day.toUpperCase()}</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>LEARNING CHECKPOINT</Text>
        <Text style={styles.cardText}>{learn}</Text>
      </View>
      <Text style={styles.note}>
        This route is intentionally a placeholder. Complete the preceding roadmap exit criteria
        before implementing it.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.sm, paddingTop: spacing.xl },
  eyebrow: { ...typography.eyebrow, color: colors.primary },
  title: { ...typography.display, color: colors.text },
  description: { ...typography.body, color: colors.textMuted },
  card: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  cardLabel: { ...typography.eyebrow, color: colors.primary },
  cardText: { ...typography.body, color: colors.text },
  note: { ...typography.caption, color: colors.textMuted },
});

