import { Link } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FeatureCard } from '@/components/feature-card';
import { Screen } from '@/components/screen';
import { ApiError, getHealth, HealthResponse } from '@/lib/api';
import { colors, radii, spacing, typography } from '@/constants/theme';

type ConnectionState =
  | { status: 'loading' }
  | { status: 'connected'; health: HealthResponse }
  | { status: 'error'; message: string };

function getErrorMessage(error: unknown): string {
  return error instanceof ApiError || error instanceof Error
    ? error.message
    : 'Could not reach the API.';
}

export default function DashboardScreen() {
  const [connection, setConnection] = useState<ConnectionState>({ status: 'loading' });

  const checkApi = useCallback(async () => {
    setConnection({ status: 'loading' });
    try {
      const health = await getHealth();
      setConnection({ status: 'connected', health });
    } catch (error) {
      setConnection({ status: 'error', message: getErrorMessage(error) });
    }
  }, []);

  useEffect(() => {
    let isCurrent = true;
    void getHealth()
      .then((health) => {
        if (isCurrent) {
          setConnection({ status: 'connected', health });
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setConnection({ status: 'error', message: getErrorMessage(error) });
        }
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  return (
    <Screen>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>FOUNDATION READY</Text>
        <Text style={styles.title}>Understand every layer. Then make it useful.</Text>
        <Text style={styles.subtitle}>
          The navigation and API boundary are in place. Build one complete vertical slice at a
          time.
        </Text>
      </View>

      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.status,
          connection.status === 'connected' ? styles.statusConnected : styles.statusNeutral,
        ]}
      >
        <View style={styles.statusCopy}>
          <Text style={styles.statusLabel}>FastAPI</Text>
          {connection.status === 'loading' && <Text style={styles.statusText}>Connecting…</Text>}
          {connection.status === 'connected' && (
            <Text style={styles.statusText}>
              Connected · {connection.health.environment} · v{connection.health.version}
            </Text>
          )}
          {connection.status === 'error' && (
            <Text style={styles.errorText}>{connection.message}</Text>
          )}
        </View>
        <Pressable accessibilityRole="button" onPress={checkApi} style={styles.retryButton}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>MVP building blocks</Text>
        <Link href="/auth" asChild>
          <FeatureCard number="01" title="Authentication" description="Supabase session and JWT flow" />
        </Link>
        <Link href="/profile" asChild>
          <FeatureCard number="02" title="Profile & targets" description="User-owned PostgreSQL data" />
        </Link>
        <Link href="/food-search" asChild>
          <FeatureCard number="03" title="Food search" description="Normalized USDA nutrition data" />
        </Link>
        <Link href="/coach" asChild>
          <FeatureCard number="04" title="AI coach" description="Read-only, grounded daily analysis" />
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.sm, paddingTop: spacing.md },
  eyebrow: { ...typography.eyebrow, color: colors.primary },
  title: { ...typography.display, color: colors.text },
  subtitle: { ...typography.body, color: colors.textMuted },
  status: {
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    padding: spacing.md,
  },
  statusConnected: { backgroundColor: colors.successSoft, borderColor: colors.success },
  statusNeutral: { backgroundColor: colors.surface, borderColor: colors.border },
  statusCopy: { flex: 1, gap: spacing.xs },
  statusLabel: { ...typography.label, color: colors.text },
  statusText: { ...typography.caption, color: colors.textMuted },
  errorText: { ...typography.caption, color: colors.danger },
  retryButton: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  retryText: { ...typography.label, color: colors.primary },
  section: { gap: spacing.sm },
  sectionTitle: { ...typography.heading, color: colors.text, marginBottom: spacing.xs },
});
