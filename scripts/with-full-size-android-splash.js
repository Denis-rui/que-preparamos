const fs = require("node:fs/promises");
const path = require("node:path");
const {
  AndroidConfig,
  withAndroidManifest,
  withDangerousMod,
  withMainActivity,
} = require("expo/config-plugins");
const { mergeContents } = require("@expo/config-plugins/build/utils/generateCode");

const launchTheme = "Theme.App.FullSizeSplash";

module.exports = function withFullSizeAndroidSplash(config) {
  config = withDangerousMod(config, [
    "android",
    async (config) => {
      const resources = path.join(config.modRequest.platformProjectRoot, "app", "src", "main", "res");
      const themeVariants = [
        ["values", "windowDisablePreview"],
        ["values-v30", "windowIsTranslucent"],
      ];

      for (const [folder, attribute] of themeVariants) {
        const directory = path.join(resources, folder);
        await fs.mkdir(directory, { recursive: true });
        await fs.writeFile(
          path.join(directory, "full_size_splash.xml"),
          `<resources>
  <style name="${launchTheme}" parent="Theme.App.SplashScreen">
    <item name="android:${attribute}">true</item>
  </style>
</resources>
`,
        );
      }
      return config;
    },
  ]);

  config = withAndroidManifest(config, (config) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(config.modResults);
    activity.$["android:theme"] = `@style/${launchTheme}`;
    return config;
  });

  return withMainActivity(config, (config) => {
    config.modResults.contents = mergeContents({
      src: config.modResults.contents,
      comment: "    //",
      tag: "qp-full-size-splash",
      anchor: /super\.onCreate\(null\)/,
      offset: 1,
      newSrc: `    // Restore an opaque activity after Android has skipped its starting window.
    if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.R) {
      setTranslucent(false)
    }`,
    }).contents;
    return config;
  });
};
