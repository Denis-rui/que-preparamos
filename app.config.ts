import type { ConfigContext, ExpoConfig } from "expo/config";

export default function appConfig({ config }: ConfigContext): ExpoConfig {
  if (!config.name || !config.slug) {
    throw new Error("Configura el nombre y el slug de la aplicación en app.json.");
  }

  const androidPackage = process.env.GOOGLE_ANDROID_PACKAGE?.trim();
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON?.trim();
  const iosBundle = process.env.GOOGLE_IOS_BUNDLE_IDENTIFIER?.trim();
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();
  const googleSuffix = ".apps.googleusercontent.com";
  const iosScheme = iosClientId?.endsWith(googleSuffix)
    ? `com.googleusercontent.apps.${iosClientId.slice(0, -googleSuffix.length)}`
    : null;
  const plugins: NonNullable<ExpoConfig["plugins"]> = [...(config.plugins ?? [])];
  if (iosScheme) {
    plugins.push(["react-native-nitro-google-signin", { iosUrlScheme: iosScheme }]);
  }

  return {
    ...config,
    name: config.name,
    slug: config.slug,
    android: {
      ...config.android,
      package: androidPackage || config.android?.package,
      googleServicesFile: googleServicesFile || config.android?.googleServicesFile,
    },
    ios: {
      ...config.ios,
      bundleIdentifier: iosBundle || config.ios?.bundleIdentifier,
    },
    plugins,
  };
}
