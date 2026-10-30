import type { ConfigContext, ExpoConfig } from 'expo/config'

import brand from './brand.json'
import { appIdentity, buildTimeEnv, clientEnv } from './env'

const firebasePlugins: NonNullable<ExpoConfig['plugins']> = clientEnv.FIREBASE_ENABLED
  ? [
      '@react-native-firebase/app',
      ['@react-native-firebase/analytics', { ios: { withoutAdIdSupport: true } }],
      '@react-native-firebase/messaging',
      '@react-native-firebase/crashlytics',
    ]
  : []

// Smaller Android builds: R8 shrinks the Java code and unused resources, and only real-phone CPUs ship.
const buildProperties: NonNullable<ExpoConfig['plugins']>[number] = [
  'expo-build-properties',
  {
    android: {
      enableMinifyInReleaseBuilds: true,
      enableShrinkResourcesInReleaseBuilds: true,
      buildArchs: ['armeabi-v7a', 'arm64-v8a'],
    },
    // React Native Firebase resolves the Apple SDK with SPM, which needs dynamic frameworks.
    ...(clientEnv.FIREBASE_ENABLED && { ios: { useFrameworks: 'dynamic' } }),
  },
]

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: appIdentity.name,
  slug: appIdentity.slug,
  owner: buildTimeEnv.EXPO_ACCOUNT_OWNER,
  version: '1.0.0',
  // OTA updates only reach builds with the same app version.
  runtimeVersion: { policy: 'appVersion' },
  ...(buildTimeEnv.EAS_PROJECT_ID && {
    updates: { url: `https://u.expo.dev/${buildTimeEnv.EAS_PROJECT_ID}` },
  }),
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: appIdentity.scheme,
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: appIdentity.bundleId,
    googleServicesFile: buildTimeEnv.GOOGLE_SERVICE_INFO_PLIST,
    supportsTablet: false,
    config: { usesNonExemptEncryption: false },
  },
  android: {
    package: appIdentity.bundleId,
    googleServicesFile: buildTimeEnv.GOOGLE_SERVICES_JSON,
    adaptiveIcon: {
      backgroundColor: brand.color,
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    // Playback only: no microphone permission and no background audio service
    [
      'expo-audio',
      { microphonePermission: false, recordAudioAndroid: false, enableBackgroundPlayback: false },
    ],
    [
      'expo-splash-screen',
      {
        backgroundColor: '#FFFAF3',
        image: './assets/images/splash-icon.png',
        imageWidth: 76,
        dark: { backgroundColor: '#1E1714', image: './assets/images/splash-icon.png' },
      },
    ],
    [
      '@sentry/react-native/expo',
      { organization: buildTimeEnv.SENTRY_ORG, project: buildTimeEnv.SENTRY_PROJECT },
    ],
    'expo-secure-store',
    [
      'expo-notifications',
      {
        // The app's own colour and a white silhouette for the status bar (a full-colour icon shows as a blank square)
        color: brand.color,
        icon: './assets/images/android-icon-monochrome.png',
        // Each alert rings with its own tone (Android plays the channel's sound)
        sounds: [
          './assets/sounds/keg_alert.wav',
          './assets/sounds/table_alert.wav',
          './assets/sounds/summary_alert.wav',
        ],
      },
    ],
    [
      'react-native-google-mobile-ads',
      {
        androidAppId: buildTimeEnv.ADMOB_ANDROID_APP_ID,
        iosAppId: buildTimeEnv.ADMOB_IOS_APP_ID,
        delayAppMeasurementInit: true,
        userTrackingUsageDescription:
          'This identifier is used to show you more relevant ads. Your own data stays on your device.',
      },
    ],
    [
      'expo-tracking-transparency',
      {
        userTrackingPermission:
          'This identifier is used to show you more relevant ads. Your own data stays on your device.',
      },
    ],
    buildProperties,
    ...firebasePlugins,
    'expo-localization',
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    env: clientEnv,
    ...(buildTimeEnv.EAS_PROJECT_ID && { eas: { projectId: buildTimeEnv.EAS_PROJECT_ID } }),
  },
})
