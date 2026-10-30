import { Redirect, Tabs } from 'expo-router'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { LanternTabBar } from '@/components/navigation/lantern-tab-bar'
import { appReminders, useAppStore } from '@/features/app'
import { channelNames, usePub } from '@/features/pub'
import { ensureChannels, scheduleReminders } from '@/lib/reminders'

/** Keeps table nudges and the closing summary in step with what happens in the place */
function useAlertSync() {
  useEffect(
    () =>
      usePub.subscribe((state, previous) => {
        if (
          state.open === previous.open &&
          state.sales === previous.sales &&
          state.settings === previous.settings
        )
          return
        if (!useAppStore.getState().remindersEnabled) return
        void ensureChannels(channelNames()).then(() => scheduleReminders(appReminders()))
      }),
    [],
  )
}

export default function AppLayout() {
  const { t } = useTranslation()
  const onboarded = useAppStore((state) => state.onboarded)
  useAlertSync()

  if (!onboarded) return <Redirect href="/welcome" />

  return (
    <Tabs tabBar={(props) => <LanternTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen
        name="index"
        options={{ title: t('tabs.home'), tabBarButtonTestID: 'tab-home' }}
      />
      <Tabs.Screen name="menu" options={{ title: t('tabs.menu') }} />
      <Tabs.Screen name="keg" options={{ title: t('tabs.keg') }} />
      <Tabs.Screen name="report" options={{ title: t('tabs.report') }} />
      <Tabs.Screen name="settings" options={{ title: t('tabs.settings') }} />
    </Tabs>
  )
}
