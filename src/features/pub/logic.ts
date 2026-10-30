/** Everything a bia hơi place sells, its tables, open bills, kegs and the day's takings */

export type Category = 'beer' | 'food' | 'drink' | 'other'
export const CATEGORIES: readonly Category[] = ['beer', 'food', 'drink', 'other']

export type MenuItem = {
  id: string
  /** A default dish, named through translations until the owner renames it */
  preset?: string
  name?: string
  emoji: string
  price: number
  category: Category
  /** Draught beer poured from the keg per unit, in ml (a glass 300, a jug 1000) */
  kegMl?: number
  hidden?: boolean
}

export type Table = { id: string; name?: string; number: number }

export type Line = { itemId: string; qty: number }

/** A table that is sitting: what it has ordered so far */
export type OpenBill = { tableId: string; openedAt: number; lines: Line[] }

export type PayMethod = 'cash' | 'transfer' | 'debt'

/** Money that left the till: a keg, ice, wages, rent */
export type Expense = { id: string; label: string; amount: number; at: number }

export type SaleLine = {
  itemId: string
  label: string
  price: number
  qty: number
  category: Category
}

export type Sale = {
  id: string
  table: string
  openedAt: number
  closedAt: number
  lines: SaleLine[]
  subtotal: number
  discount: number
  total: number
  method: PayMethod
  /** Who owes it, for a bill put on the tab */
  debtor?: string
  /** When a tab was paid off, and how */
  settledAt?: number
  settledMethod?: 'cash' | 'transfer'
}

export type Keg = { id: string; sizeMl: number; pouredMl: number; tappedAt: number }

export const KEG_SIZES_L = [20, 30, 50] as const

/** A typical Hanoi bia hơi menu with 2026 prices in đồng */
export const DEFAULT_MENU: readonly MenuItem[] = [
  { id: 'glass', preset: 'glass', emoji: '🍺', price: 15000, category: 'beer', kegMl: 300 },
  { id: 'jug', preset: 'jug', emoji: '🍻', price: 45000, category: 'beer', kegMl: 1000 },
  { id: 'hanoi', preset: 'hanoi', emoji: '🍾', price: 20000, category: 'beer' },
  { id: 'saigon', preset: 'saigon', emoji: '🍾', price: 20000, category: 'beer' },
  { id: 'tiger', preset: 'tiger', emoji: '🥫', price: 25000, category: 'beer' },
  { id: 'heineken', preset: 'heineken', emoji: '🥫', price: 30000, category: 'beer' },
  { id: 'peanuts', preset: 'peanuts', emoji: '🥜', price: 20000, category: 'food' },
  { id: 'tofu', preset: 'tofu', emoji: '🧈', price: 30000, category: 'food' },
  { id: 'nem', preset: 'nem', emoji: '🥟', price: 50000, category: 'food' },
  { id: 'squid', preset: 'squid', emoji: '🦑', price: 120000, category: 'food' },
  { id: 'corn', preset: 'corn', emoji: '🌽', price: 40000, category: 'food' },
  { id: 'fries', preset: 'fries', emoji: '🍟', price: 40000, category: 'food' },
  { id: 'snails', preset: 'snails', emoji: '🐚', price: 60000, category: 'food' },
  { id: 'cucumber', preset: 'cucumber', emoji: '🥒', price: 15000, category: 'food' },
  { id: 'chicken', preset: 'chicken', emoji: '🍗', price: 90000, category: 'food' },
  { id: 'iced-tea', preset: 'icedTea', emoji: '🍵', price: 5000, category: 'drink' },
  { id: 'soda', preset: 'soda', emoji: '🥤', price: 15000, category: 'drink' },
  { id: 'water', preset: 'water', emoji: '💧', price: 10000, category: 'drink' },
]

export const DEFAULT_TABLES: readonly Table[] = Array.from({ length: 12 }, (_, i) => ({
  id: `t${i + 1}`,
  number: i + 1,
}))

/** Đồng with dot thousands: 145.000 ₫ */
export function formatVnd(amount: number, locale = 'vi-VN') {
  return `${Math.round(amount).toLocaleString(locale === 'vi' ? 'vi-VN' : locale)} ₫`
}

/** Short đồng for tight spots: 15k, 1,2tr */
export function shortVnd(amount: number) {
  if (amount >= 1_000_000)
    return `${(amount / 1_000_000).toFixed(amount % 1_000_000 ? 1 : 0).replace('.', ',')}tr`
  if (amount >= 1000) return `${Math.round(amount / 1000)}k`
  return `${amount}`
}

export const itemById = (menu: readonly MenuItem[], id: string) =>
  menu.find((item) => item.id === id)

export function billSubtotal(lines: readonly Line[], menu: readonly MenuItem[]) {
  return lines.reduce((sum, line) => sum + (itemById(menu, line.itemId)?.price ?? 0) * line.qty, 0)
}

/** Discount as a percentage (0–100) or a fixed amount; never below zero */
export function billTotal(subtotal: number, discount: { percent?: number; amount?: number }) {
  const off = discount.amount ?? Math.round((subtotal * (discount.percent ?? 0)) / 100)
  return Math.max(0, subtotal - off)
}

/** Each person's share, rounded up to the nearest 1.000 ₫ so nobody pays coins */
export function splitEvenly(total: number, people: number) {
  if (people < 1) return total
  return Math.ceil(total / people / 1000) * 1000
}

/** Draught beer this order pours, in ml */
export function draughtMl(lines: readonly Line[], menu: readonly MenuItem[]) {
  return lines.reduce((sum, line) => sum + (itemById(menu, line.itemId)?.kegMl ?? 0) * line.qty, 0)
}

export const kegLeftMl = (keg: Keg) => Math.max(0, keg.sizeMl - keg.pouredMl)
export const kegShare = (keg: Keg) => (keg.sizeMl ? kegLeftMl(keg) / keg.sizeMl : 0)

/** How many more glasses the keg still holds */
export const glassesLeft = (keg: Keg, glassMl = 300) => Math.floor(kegLeftMl(keg) / glassMl)

/** True when a pour takes the keg across the low threshold (share of the keg, 0–1) */
export function crossedLow(before: number, after: number, sizeMl: number, threshold: number) {
  const line = sizeMl * threshold
  return sizeMl - before > line && sizeMl - after <= line
}

export const minutesOpen = (bill: OpenBill, now = Date.now()) =>
  Math.max(0, Math.floor((now - bill.openedAt) / 60_000))

/** Local YYYY-MM-DD */
export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

/**
 * A business day runs from the opening hour to the next morning, so a bill settled at 1 a.m.
 * counts for the night before.
 */
export function businessDay(ms: number, startHour = 6) {
  const date = new Date(ms)
  if (date.getHours() < startHour) date.setDate(date.getDate() - 1)
  return dayKey(date)
}

export type DayReport = {
  revenue: number
  bills: number
  averageBill: number
  discount: number
  cash: number
  transfer: number
  /** Bills put on the tab this day and not yet paid */
  debt: number
  /** Old tabs paid off this day */
  collected: number
  expenses: number
  /** Takings minus what was spent */
  profit: number
  beerLitres: number
  byCategory: Record<Category, number>
  top: { itemId: string; label: string; qty: number; amount: number }[]
  byHour: number[]
}

/** The takings of one business day */
export function dayReport(
  sales: readonly Sale[],
  day: string,
  menu: readonly MenuItem[],
  expenses: readonly Expense[] = [],
  startHour = 6,
): DayReport {
  const today = sales.filter((sale) => businessDay(sale.closedAt, startHour) === day)
  const byCategory: Record<Category, number> = { beer: 0, food: 0, drink: 0, other: 0 }
  const items = new Map<string, { itemId: string; label: string; qty: number; amount: number }>()
  const byHour = Array.from({ length: 24 }, () => 0)
  let beerMl = 0
  for (const sale of today) {
    byHour[new Date(sale.closedAt).getHours()]! += sale.total
    for (const line of sale.lines) {
      byCategory[line.category] += line.price * line.qty
      beerMl += (itemById(menu, line.itemId)?.kegMl ?? 0) * line.qty
      const entry = items.get(line.itemId) ?? {
        itemId: line.itemId,
        label: line.label,
        qty: 0,
        amount: 0,
      }
      items.set(line.itemId, {
        ...entry,
        qty: entry.qty + line.qty,
        amount: entry.amount + line.price * line.qty,
      })
    }
  }
  const revenue = today.reduce((sum, sale) => sum + sale.total, 0)
  const spent = expenses
    .filter((expense) => businessDay(expense.at, startHour) === day)
    .reduce((sum, expense) => sum + expense.amount, 0)
  return {
    revenue,
    bills: today.length,
    averageBill: today.length ? Math.round(revenue / today.length) : 0,
    discount: today.reduce((sum, sale) => sum + (sale.subtotal - sale.total), 0),
    cash: today.filter((sale) => sale.method === 'cash').reduce((sum, sale) => sum + sale.total, 0),
    transfer: today
      .filter((sale) => sale.method === 'transfer')
      .reduce((sum, sale) => sum + sale.total, 0),
    debt: today
      .filter((sale) => sale.method === 'debt' && !sale.settledAt)
      .reduce((sum, sale) => sum + sale.total, 0),
    collected: sales
      .filter((sale) => sale.settledAt && businessDay(sale.settledAt, startHour) === day)
      .reduce((sum, sale) => sum + sale.total, 0),
    expenses: spent,
    profit: revenue - spent,
    beerLitres: Math.round(beerMl / 100) / 10,
    byCategory,
    top: [...items.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
    byHour,
  }
}

/** Revenue for each of the last `days` business days, oldest first */
/** Unpaid tabs grouped by who owes them, biggest first */
export function openDebts(sales: readonly Sale[]) {
  const people = new Map<string, { name: string; total: number; sales: Sale[] }>()
  for (const sale of sales) {
    if (sale.method !== 'debt' || sale.settledAt) continue
    const name = sale.debtor?.trim() || '?'
    const key = name.toLocaleLowerCase('vi')
    const entry = people.get(key) ?? { name, total: 0, sales: [] }
    people.set(key, { ...entry, total: entry.total + sale.total, sales: [...entry.sales, sale] })
  }
  return [...people.values()].sort((a, b) => b.total - a.total)
}

export function revenueByDay(sales: readonly Sale[], days: number, now = Date.now()) {
  const result: { day: string; revenue: number }[] = []
  for (let i = days - 1; i >= 0; i--) {
    const day = businessDay(now - i * 86_400_000)
    result.push({
      day,
      revenue: sales
        .filter((sale) => businessDay(sale.closedAt) === day)
        .reduce((sum, sale) => sum + sale.total, 0),
    })
  }
  return result
}

export const newId = (prefix: string, now = Date.now()) =>
  `${prefix}${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`
