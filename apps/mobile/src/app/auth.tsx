import { FeaturePlaceholder } from '@/components/feature-placeholder';

export default function AuthScreen() {
  return (
    <FeaturePlaceholder
      day="Day 2"
      title="Authentication"
      description="Supabase sign-up, sign-in, session restoration, and verified JWT requests belong here."
      learn="Authentication vs. authorization, token signatures, expiry, and secure client configuration."
    />
  );
}

