export const ALERT_CHANNELS = {
  'keg-alert': 'keg_alert.wav',
  'table-alert': 'table_alert.wav',
  'summary-alert': 'summary_alert.wav',
} as const
export type AlertChannel = keyof typeof ALERT_CHANNELS
export type Reminder = {
  id: string
  date: Date
  title: string
  body: string
  url: string
  channel?: AlertChannel
}
export const ensureChannels = async (_names: Record<AlertChannel, string>) => {}
export const alertNow = async (_c: AlertChannel, _t: string, _b: string, _u: string) => {}
export const enableReminders = async (_reminders: Reminder[]) => false
export const scheduleReminders = async (_reminders: Reminder[]) => {}
export const disableReminders = async () => {}
export const onReminderOpened = (_open: (url: string) => void) => () => {}
export const dailyReminders = (
  _times: readonly string[],
  _content: { title: string; body: string; url: string },
): Reminder[] => []
