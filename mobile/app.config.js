const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = ({ config }) => {
  const buildProfile = process.env.EAS_BUILD_PROFILE;
  if (process.env.EAS_BUILD === 'true' && ['preview', 'production'].includes(buildProfile) &&
      process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATORS === 'true') {
    throw new Error('La app distribuida no puede usar los emuladores de Firebase.');
  }

  const googleServicesFile = process.env.PROMOWEAPP_GOOGLE_SERVICES_FILE || config.android?.googleServicesFile;
  const googleServicesInfoPlist = process.env.PROMOWEAPP_IOS_GOOGLE_SERVICES_FILE || config.ios?.googleServicesFile;
  const mapsKey = process.env.PROMOWEAPP_ANDROID_MAPS_KEY;
  const easProjectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID || config.extra?.eas?.projectId || process.env.EAS_BUILD_PROJECT_ID;
  const webBasePath = process.env.PROMOWEAPP_WEB_BASE_PATH;

  return withAppBuildGradle({
    ...config,
    ...(webBasePath ? { experiments: { ...config.experiments, baseUrl: webBasePath } } : {}),
    scheme: 'visitsantarosa',
    android: {
      ...config.android,
      package: 'com.promoweapp.visitsantarosa',
      permissions: ['CAMERA', 'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'POST_NOTIFICATIONS'],
      blockedPermissions: ['android.permission.RECORD_AUDIO'],
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
    ios: {
      ...config.ios,
      bundleIdentifier: 'com.promoweapp.visitsantarosa',
      ...(googleServicesInfoPlist ? { googleServicesFile: googleServicesInfoPlist } : {}),
    },
    plugins: [
      ...config.plugins,
      ['expo-camera', { recordAudioAndroid: false }],
      'expo-notifications',
      'expo-secure-store',
      'expo-sharing',
      ...(mapsKey ? [['react-native-maps', { androidGoogleMapsApiKey: mapsKey }]] : []),
    ],
    extra: {
      ...config.extra,
      androidMapsConfigured: Boolean(mapsKey),
      androidPushConfigured: Boolean(googleServicesFile && easProjectId),
      ...(easProjectId ? { eas: { ...config.extra?.eas, projectId: easProjectId } } : {}),
    },
  }, (nativeConfig) => {
    const marker = '-DCMAKE_OBJECT_PATH_MAX=235';
    const build = nativeConfig.modResults;
    if (build.language === 'groovy' && build.contents.includes('-DCMAKE_OBJECT_PATH_MAX=')) {
      build.contents = build.contents.replace(/-DCMAKE_OBJECT_PATH_MAX=\d+/g, marker);
    } else if (build.language === 'groovy') {
      build.contents = build.contents.replace(
        /^(\s*)defaultConfig\s*\{/m,
        `$1defaultConfig {\n        externalNativeBuild { cmake { arguments "${marker}" } }`,
      );
    }
    return nativeConfig;
  });
};
