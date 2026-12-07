import type { ConfigContext, ExpoConfig } from "expo/config";

export default function getConfig({ config }: ConfigContext): ExpoConfig {
  return {
    ...config,
    name: config.name ?? "ECOTRACK",
    slug: config.slug ?? "ecotrack-mobile",
    android: {
      ...config.android,
      googleServicesFile:
        process.env.GOOGLE_SERVICES_JSON ??
        config.android?.googleServicesFile ??
        "./google-services.json",
    },
  };
}
