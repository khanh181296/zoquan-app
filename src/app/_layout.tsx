import '@/global.css'
import '@/lib/theme/interop'
import '@/lib/i18n'

import {
  BeVietnamPro_400Regular,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
  BeVietnamPro_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/be-vietnam-pro'
import { type Href, router, Stack, useNavigationContainerRef, usePathname } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { ErrorFallback } from '@/components/error-fallback'
import { appReminders, useAppStore } from '@/features/app'
import { usePremium } from '@/features/premium'
import { channelNames } from '@/features/pub'
import { initAds, setAdsEnabled } from '@/lib/ads'
import { analytics } from '@/lib/analytics'
import { setupQueryManagers } from '@/lib/api'
import { initFirebase, startPushNotifications } from '@/lib/firebase'
import { initMonitoring, navigationIntegration, wrapRoot } from '@/lib/monitoring'
import { useOtaUpdates } from '@/lib/ota'
import { ensureChannels, onReminderOpened, scheduleReminders } from '@/lib/reminders'
import { initSound } from '@/lib/sound'
import { loadColorSchemePreference } from '@/lib/theme'
import { AppProviders } from '@/providers/app-providers'

export const ErrorBoundary = ErrorFallback

export const unstable_settings = { initialRouteName: '(app)' }

initMonitoring()
initFirebase()
void SplashScreen.preventAutoHideAsync()
loadColorSchemePreference()
setupQueryManagers()

function RootLayout() {
  const navigationRef = useNavigationContainerRef()
  const pathname = usePathname()
  const { i18n } = useTranslation()
  const remindersEnabled = useAppStore((state) => state.remindersEnabled)
  const plus = usePremium((state) => state.plus)
  const [fontsLoaded, fontError] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_500Medium,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
    BeVietnamPro_800ExtraBold,
  })
  useOtaUpdates()

  useEffect(() => {
    navigationIntegration.registerNavigationContainer(navigationRef)
  }, [navigationRef])

  useEffect(() => {
    analytics.screen(pathname)
  }, [pathname])

  useEffect(() => {
    if (!fontsLoaded && !fontError) return
    void SplashScreen.hideAsync()
    // Consent form (where required) and the iOS tracking prompt, once the UI is visible
    void initAds()
    void initSound()
  }, [fontsLoaded, fontError])

  useEffect(() => {
    setAdsEnabled(!plus)
  }, [plus])

  // Alert channels (each with its own sound) exist before anything is scheduled
  useEffect(() => {
    void ensureChannels(channelNames())
  }, [])

  // Roll the reminders forward on every start; text follows the app language
  useEffect(() => {
    if (remindersEnabled) void scheduleReminders(appReminders())
  }, [remindersEnabled, i18n.language])

  // A tapped reminder or push opens the screen it points to
  useEffect(() => onReminderOpened((url) => router.push(url as Href)), [])
  useEffect(
    () => startPushNotifications(i18n.language, (url) => router.push(url as Href)),
    [i18n.language],
  )

  if (!fontsLoaded && !fontError) return null

  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(app)" />
        <Stack.Screen name="table/[id]" />
        <Stack.Screen name="checkout/[id]" />
        <Stack.Screen name="item" />
        <Stack.Screen name="debts" />
        <Stack.Screen name="expenses" />
        <Stack.Screen name="about" />
        <Stack.Screen name="licenses" />
        <Stack.Screen name="feedback" />
        <Stack.Screen name="legal/[doc]" />
        <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
        <Stack.Screen name="premium" options={{ presentation: 'modal' }} />
      </Stack>
    </AppProviders>
  )
}

export default wrapRoot(RootLayout)
