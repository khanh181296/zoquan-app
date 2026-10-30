import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'

export type Reminder = {
  id: string
  date: Date
  title: string
  body: string
  url: string
  /** Android channel (see ALERT_CHANNELS); its sound is the one that plays */
  channel?: AlertChannel
}

/**
 * Android plays a channel's sound, not the notification's, and a channel's sound cannot change
 * once created; so every kind of alert has its own channel named after its sound.
 */
export const ALERT_CHANNELS = {
  'keg-alert': 'keg_alert.wav',
  'table-alert': 'table_alert.wav',
  'summary-alert': 'summary_alert.wav',
} as const
export type AlertChannel = keyof typeof ALERT_CHANNELS

let channelsReady: Promise<unknown> | null = null
/** Creates the alert channels once, with the names shown in the phone's settings */
export function ensureChannels(names: Record<AlertChannel, string>) {
  if (Platform.OS !== 'android') return Promise.resolve()
  channelsReady ??= Promise.all(
    (Object.keys(ALERT_CHANNELS) as AlertChannel[]).map((channel) =>
      Notifications.setNotificationChannelAsync(channel, {
        name: names[channel],
        importance: Notifications.AndroidImportance.HIGH,
        sound: ALERT_CHANNELS[channel],
        vibrationPattern: [0, 200, 120, 200],
      }),
    ),
  ).catch(() => undefined)
  return channelsReady
}

/** Shows an alert right now with its own sound (used for the keg running low) */
export async function alertNow(channel: AlertChannel, title: string, body: string, url: string) {
  const { status } = await Notifications.getPermissionsAsync()
  if (status !== 'granted') return
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: { url }, sound: ALERT_CHANNELS[channel] },
    trigger: Platform.OS === 'android' ? { channelId: channel } : null,
  }).catch(() => undefined)
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
})

/** Ask for permission (once) and schedule the given reminders. */
export async function enableReminders(reminders: Reminder[]) {
  let { status } = await Notifications.getPermissionsAsync()
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status
  if (status !== 'granted') return false
  await scheduleReminders(reminders)
  return true
}

/** Replaces every scheduled reminder with `reminders`, one notification each. */
export async function scheduleReminders(reminders: Reminder[]) {
  // The sounds only play once their channels exist
  await channelsReady
  await disableReminders()
  for (const reminder of reminders) {
    await Notifications.scheduleNotificationAsync({
      identifier: reminder.id,
      content: {
        title: reminder.title,
        body: reminder.body,
        data: { url: reminder.url },
        sound: reminder.channel ? ALERT_CHANNELS[reminder.channel] : undefined,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminder.date,
        channelId: reminder.channel,
      },
    })
  }
}

export async function disableReminders() {
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined)
}

/** Opens the screen a tapped reminder points to, including when it launched the app. */
export function onReminderOpened(open: (url: string) => void) {
  const handle = (response: Notifications.NotificationResponse | null) => {
    const url = response?.notification.request.content.data?.url
    if (typeof url === 'string') open(url)
  }
  void Notifications.getLastNotificationResponseAsync().then(handle)
  const subscription = Notifications.addNotificationResponseReceivedListener(handle)
  return () => subscription.remove()
}

/** Daily reminders at fixed times ("HH:MM") for the next `days` days */
export function dailyReminders(
  times: readonly string[],
  content: { title: string; body: string; url: string },
  now = new Date(),
  days = 7,
): Reminder[] {
  const reminders: Reminder[] = []
  for (let day = 0; day < days; day++) {
    for (const time of times) {
      const [hours = 0, minutes = 0] = time.split(':').map(Number)
      const date = new Date(now)
      date.setDate(now.getDate() + day)
      date.setHours(hours, minutes, 0, 0)
      if (date > now) reminders.push({ id: `${date.toISOString()}`, date, ...content })
    }
  }
  return reminders
}
