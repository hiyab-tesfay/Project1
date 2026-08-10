import { FeaturePlaceholder } from '@/components/feature-placeholder';

export default function FoodSearchScreen() {
  return (
    <FeaturePlaceholder
      day="Day 3"
      title="Food search"
      description="Search USDA through FastAPI, then normalize the four MVP nutrients per 100 grams."
      learn="External API adapters, timeouts, caching, missing data, and typed server state."
    />
  );
}

