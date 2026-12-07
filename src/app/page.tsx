import HomePage from "@/components/HomePage";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_FEATURES,
  type FeatureCard,
  type LandingMetrics,
} from "@/types/database";

async function getSiteData(): Promise<{
  metrics: LandingMetrics | null;
  features: FeatureCard[];
}> {
  const supabase = await createClient();

  const [metricsResult, featuresResult] = await Promise.all([
    supabase.rpc("get_landing_metrics"),
    supabase.from("feature_cards").select("*").order("sort_order"),
  ]);

  if (metricsResult.error) {
    console.error("Could not load live landing metrics:", metricsResult.error);
  }
  if (featuresResult.error) {
    console.error("Could not load landing feature cards:", featuresResult.error);
  }

  return {
    metrics: metricsResult.data?.[0] ?? null,
    features:
      featuresResult.data && featuresResult.data.length > 0
        ? featuresResult.data
        : DEFAULT_FEATURES,
  };
}

export default async function Home() {
  const { metrics, features } = await getSiteData();

  return <HomePage metrics={metrics} features={features} />;
}
