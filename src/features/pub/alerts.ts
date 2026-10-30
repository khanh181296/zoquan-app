import { i18n } from '@/lib/i18n'
import { alertNow, type Reminder } from '@/lib/reminders'

import { businessDay, dayReport, formatVnd, glassesLeft, kegLeftMl } from './logic'
import { durationLabel, tableLabel } from './names'
import { usePub } from './store'

type Translate = (key: string, options?: Record<string, unknown>) => string
const t = i18n.t.bind(i18n) as unknown as Translate

export const channelNames = () => ({
  'keg-alert': t('alerts.channelKeg'),
  'table-alert': t('alerts.channelTable'),
  'summary-alert': t('alerts.channelSummary'),
})

/**
 * Everything the place should be told about from now on: a nudge for each table that will have
 * sat a long time, and tonight's takings at closing time.
 */
export function pubReminders(now = new Date()): Reminder[] {
  const { open, tables, settings, sales, menu } = usePub.getState()
  const reminders: Reminder[] = []
  if (settings.longStayMin > 0) {
    for (const bill of Object.values(open)) {
      const date = new Date(bill.openedAt + settings.longStayMin * 60_000)
      if (date <= now) continue
      const name = tableLabel(tables.find((table) => table.id === bill.tableId))
      reminders.push({
        id: `table-${bill.tableId}`,
        date,
        title: t('alerts.tableTitle', { name, time: durationLabel(settings.longStayMin) }),
        body: t('alerts.tableBody'),
        url: `/table/${bill.tableId}`,
        channel: 'table-alert',
      })
    }
  }
  const [h = 23, m = 30] = settings.closingTime.split(':').map(Number)
  const closing = new Date(now)
  closing.setHours(h, m, 0, 0)
  if (closing <= now) closing.setDate(closing.getDate() + 1)
  const report = dayReport(
    sales,
    businessDay(closing.getTime() - 60_000, settings.dayStartHour),
    menu,
  )
  reminders.push({
    id: 'summary',
    date: closing,
    title: t('alerts.summaryTitle', { amount: formatVnd(report.revenue) }),
    body: t('alerts.summaryBody', { bills: report.bills, litres: report.beerLitres }),
    url: '/report',
    channel: 'summary-alert',
  })
  return reminders
}

/** Rings the keg alert straight away */
export function alertKegLow() {
  const { keg } = usePub.getState()
  if (!keg) return
  const litres = Math.round(kegLeftMl(keg) / 100) / 10
  void alertNow(
    'keg-alert',
    t('alerts.kegTitle'),
    t('keg.lowBody', { l: litres, count: glassesLeft(keg) }),
    '/keg',
  )
}
