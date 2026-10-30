jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    expoConfig: {
      extra: {
        env: {
          APP_ENV: 'development',
          API_URL: 'https://api.test',
          API_TIMEOUT_MS: 1000,
          USE_MOCK_API: false,
          SENTRY_DSN: '',
          FIREBASE_ENABLED: false,
          ADMOB_BANNER_ANDROID: '',
          ADMOB_BANNER_IOS: '',
          ADMOB_REWARDED_ANDROID: '',
          ADMOB_REWARDED_IOS: '',
          ADMOB_INTERSTITIAL_ANDROID: '',
          ADMOB_INTERSTITIAL_IOS: '',
        },
      },
    },
  },
}))

jest.mock('react-native-mmkv', () => {
  const store = new Map<string, string | number | boolean>()
  const mmkv = {
    set: (key: string, value: string | number | boolean) => store.set(key, value),
    getString: (key: string) => store.get(key) as string | undefined,
    getBoolean: (key: string) => store.get(key) as boolean | undefined,
    getNumber: (key: string) => store.get(key) as number | undefined,
    contains: (key: string) => store.has(key),
    remove: (key: string) => store.delete(key),
    clearAll: () => store.clear(),
    getAllKeys: () => [...store.keys()],
    addOnValueChangedListener: () => ({ remove: () => undefined }),
  }
  return {
    createMMKV: () => mmkv,
    useMMKVString: (key: string) => [store.get(key), (value: string) => store.set(key, value)],
  }
})

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>()
  return {
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 0,
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => void store.set(key, value)),
    deleteItemAsync: jest.fn(async (key: string) => void store.delete(key)),
  }
})

jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
)

jest.mock('react-native-keyboard-controller', () =>
  require('react-native-keyboard-controller/jest'),
)

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
)

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'))
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'))

// Icons are irrelevant in unit tests and lucide ships ESM-only builds.
jest.mock('lucide-react-native', () => new Proxy({}, { get: () => () => null }))

// Native-only services; screens just need them to be callable.
jest.mock('@/lib/ads', () => ({
  AdBanner: () => null,
  initAds: jest.fn(async () => false),
  showRewardedAd: jest.fn(async () => false),
  maybeShowInterstitial: jest.fn(),
  prepareInterstitial: jest.fn(async () => {}),
  privacyOptionsRequired: jest.fn(async () => false),
  showPrivacyOptions: jest.fn(async () => {}),
  setAdsEnabled: jest.fn(),
}))
jest.mock('@/lib/reminders', () => ({
  enableReminders: jest.fn(async () => true),
  scheduleReminders: jest.fn(async () => {}),
  disableReminders: jest.fn(async () => {}),
  onReminderOpened: jest.fn(() => () => {}),
  dailyReminders: jest.fn(() => []),
  ensureChannels: jest.fn(async () => {}),
  alertNow: jest.fn(async () => {}),
  ALERT_CHANNELS: {},
}))

jest.mock('@/lib/sound', () => ({
  initSound: jest.fn(),
  playEffect: jest.fn(),
  stopEffect: jest.fn(),
  playMusic: jest.fn(),
  useScreenMusic: jest.fn(),
  useSoundPrefs: Object.assign(
    (selector: (state: { music: boolean; effects: boolean }) => unknown) =>
      selector({ music: true, effects: true }),
    {
      getState: () => ({ music: true, effects: true, setMusic: jest.fn(), setEffects: jest.fn() }),
    },
  ),
}))

jest.mock('@/lib/review', () => ({ maybeAskForReview: jest.fn(async () => {}) }))

jest.mock('@/lib/reset', () => ({ deleteAllData: jest.fn(async () => {}) }))
