import { useTranslation } from 'react-i18next'

import { i18n } from '@/lib/i18n'

import type { MenuItem, Table } from './logic'

type Translate = (key: string, options?: Record<string, unknown>) => string
const t = () => i18n.t.bind(i18n) as unknown as Translate

/** A menu item's name: the owner's own, or the default dish in the app language */
export const itemLabel = (item: MenuItem) =>
  item.name?.trim() || (item.preset ? t()(`items.${item.preset}`) : '?')

/** "Bàn 5", or the name the owner gave the table */
export const tableLabel = (table: Table | undefined) =>
  table ? table.name?.trim() || t()('tables.table', { n: table.number }) : '?'

/** "45 phút" or "1g20p" */
export function durationLabel(minutes: number) {
  if (minutes < 60) return t()('tables.minutes', { m: minutes })
  return t()('tables.duration', {
    h: Math.floor(minutes / 60),
    m: String(minutes % 60).padStart(2, '0'),
  })
}

/** Re-renders with the language, so names follow it */
export function useLabels() {
  const { t: typed, i18n: instance } = useTranslation()
  return {
    t: typed as unknown as Translate,
    locale: instance.language === 'en' ? 'en-US' : 'vi-VN',
    itemLabel,
    tableLabel,
    durationLabel,
  }
}
