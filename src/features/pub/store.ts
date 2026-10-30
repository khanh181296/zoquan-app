import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { zustandStorage } from '@/lib/storage'

import {
  billSubtotal,
  billTotal,
  crossedLow,
  DEFAULT_MENU,
  DEFAULT_TABLES,
  draughtMl,
  type Expense,
  itemById,
  type Keg,
  type MenuItem,
  newId,
  type OpenBill,
  type PayMethod,
  type Sale,
  type Table,
} from './logic'

export type PubSettings = {
  /** Warn when the keg falls to this share (0–1) */
  kegLow: number
  /** Nudge about a table that has sat this long without paying, in minutes (0 = off) */
  longStayMin: number
  /** "HH:MM" for the end-of-day takings summary */
  closingTime: string
  /** Hour the business day starts; sales before it count for the night before */
  dayStartHour: number
}

type PubState = {
  menu: MenuItem[]
  tables: Table[]
  open: Record<string, OpenBill>
  sales: Sale[]
  keg: Keg | null
  expenses: Expense[]
  settings: PubSettings
  /** Labels resolved by the screen, so sales keep the name the item had when it was sold */
  order: (tableId: string, itemId: string, delta: number, now?: number) => { kegLow: boolean }
  clearTable: (tableId: string) => void
  /** Moves a bill, or joins it onto a table that is already sitting */
  moveTable: (from: string, to: string) => 'moved' | 'merged' | false
  checkout: (
    tableId: string,
    payment: { percent?: number; amount?: number; method: PayMethod; debtor?: string },
    label: (item: MenuItem) => string,
    tableName: string,
    now?: number,
  ) => Sale | null
  removeSale: (id: string) => void
  settleDebt: (ids: string[], method: 'cash' | 'transfer', now?: number) => void
  addExpense: (label: string, amount: number, now?: number) => void
  removeExpense: (id: string) => void
  tapKeg: (sizeMl: number, now?: number) => void
  adjustKeg: (leftMl: number) => void
  saveItem: (item: Omit<MenuItem, 'id'> & { id?: string }) => string
  deleteItem: (id: string) => void
  setTableCount: (count: number) => void
  renameTable: (id: string, name: string) => void
  setSettings: (settings: Partial<PubSettings>) => void
}

export const DEFAULT_SETTINGS: PubSettings = {
  kegLow: 0.2,
  longStayMin: 180,
  closingTime: '23:30',
  dayStartHour: 6,
}

export const usePub = create<PubState>()(
  persist(
    (set, get) => ({
      menu: [...DEFAULT_MENU],
      tables: [...DEFAULT_TABLES],
      open: {},
      sales: [],
      keg: null,
      expenses: [],
      settings: DEFAULT_SETTINGS,

      order: (tableId, itemId, delta, now = Date.now()) => {
        const { open, menu, keg, settings } = get()
        const bill = open[tableId] ?? { tableId, openedAt: now, lines: [] }
        const current = bill.lines.find((line) => line.itemId === itemId)?.qty ?? 0
        const qty = Math.max(0, current + delta)
        if (qty === current) return { kegLow: false }
        const lines = qty
          ? bill.lines.some((line) => line.itemId === itemId)
            ? bill.lines.map((line) => (line.itemId === itemId ? { ...line, qty } : line))
            : [...bill.lines, { itemId, qty }]
          : bill.lines.filter((line) => line.itemId !== itemId)
        // Draught beer comes straight out of the keg as it is served, and goes back if taken off
        const pour = (itemById(menu, itemId)?.kegMl ?? 0) * (qty - current)
        const nextKeg = keg && pour ? { ...keg, pouredMl: Math.max(0, keg.pouredMl + pour) } : keg
        const nextOpen = { ...open }
        if (lines.length) nextOpen[tableId] = { ...bill, lines }
        else delete nextOpen[tableId]
        set({ open: nextOpen, keg: nextKeg })
        return {
          kegLow:
            !!keg &&
            pour > 0 &&
            crossedLow(keg.pouredMl, nextKeg!.pouredMl, keg.sizeMl, settings.kegLow),
        }
      },

      clearTable: (tableId) => {
        const { open, menu, keg } = get()
        const bill = open[tableId]
        if (!bill) return
        const back = draughtMl(bill.lines, menu)
        const nextOpen = { ...open }
        delete nextOpen[tableId]
        set({
          open: nextOpen,
          keg: keg ? { ...keg, pouredMl: Math.max(0, keg.pouredMl - back) } : keg,
        })
      },

      moveTable: (from, to) => {
        const { open } = get()
        const source = open[from]
        if (!source || from === to) return false
        const target = open[to]
        const lines = target ? [...target.lines] : []
        for (const line of source.lines) {
          const index = lines.findIndex((existing) => existing.itemId === line.itemId)
          if (index >= 0) lines[index] = { ...lines[index]!, qty: lines[index]!.qty + line.qty }
          else lines.push(line)
        }
        const nextOpen = {
          ...open,
          [to]: {
            tableId: to,
            openedAt: Math.min(source.openedAt, target?.openedAt ?? source.openedAt),
            lines,
          },
        }
        delete nextOpen[from]
        set({ open: nextOpen })
        return target ? 'merged' : 'moved'
      },

      checkout: (tableId, payment, label, tableName, now = Date.now()) => {
        const { open, menu, sales } = get()
        const bill = open[tableId]
        if (!bill?.lines.length) return null
        const subtotal = billSubtotal(bill.lines, menu)
        const sale: Sale = {
          id: newId('s', now),
          table: tableName,
          openedAt: bill.openedAt,
          closedAt: now,
          lines: bill.lines.flatMap((line) => {
            const item = itemById(menu, line.itemId)
            return item
              ? [
                  {
                    itemId: item.id,
                    label: label(item),
                    price: item.price,
                    qty: line.qty,
                    category: item.category,
                  },
                ]
              : []
          }),
          subtotal,
          discount: subtotal - billTotal(subtotal, payment),
          total: billTotal(subtotal, payment),
          method: payment.method,
          ...(payment.method === 'debt' ? { debtor: payment.debtor?.trim() || tableName } : {}),
        }
        const nextOpen = { ...open }
        delete nextOpen[tableId]
        // Keep a year of sales; older ones are only needed for the long view
        const cutoff = now - 400 * 86_400_000
        set({
          open: nextOpen,
          sales: [
            // An unpaid tab is never dropped, however old
            ...sales.filter((s) => s.closedAt >= cutoff || (s.method === 'debt' && !s.settledAt)),
            sale,
          ],
        })
        return sale
      },

      removeSale: (id) => set({ sales: get().sales.filter((sale) => sale.id !== id) }),

      settleDebt: (ids, method, now = Date.now()) =>
        set({
          sales: get().sales.map((sale) =>
            ids.includes(sale.id) && sale.method === 'debt' && !sale.settledAt
              ? { ...sale, settledAt: now, settledMethod: method }
              : sale,
          ),
        }),

      addExpense: (label, amount, now = Date.now()) => {
        if (!label.trim() || amount <= 0) return
        const cutoff = now - 400 * 86_400_000
        set({
          expenses: [
            ...get().expenses.filter((expense) => expense.at >= cutoff),
            { id: newId('e', now), label: label.trim(), amount: Math.round(amount), at: now },
          ],
        })
      },

      removeExpense: (id) =>
        set({ expenses: get().expenses.filter((expense) => expense.id !== id) }),

      tapKeg: (sizeMl, now = Date.now()) =>
        set({ keg: { id: newId('k', now), sizeMl, pouredMl: 0, tappedAt: now } }),

      adjustKeg: (leftMl) => {
        const { keg } = get()
        if (!keg) return
        set({ keg: { ...keg, pouredMl: Math.min(keg.sizeMl, Math.max(0, keg.sizeMl - leftMl)) } })
      },

      saveItem: ({ id, ...item }) => {
        const { menu } = get()
        if (id && menu.some((existing) => existing.id === id)) {
          set({
            menu: menu.map((existing) =>
              existing.id === id ? { ...existing, ...item, id } : existing,
            ),
          })
          return id
        }
        const created = newId('m')
        set({ menu: [...menu, { ...item, id: created }] })
        return created
      },

      // A sold item may still sit on an open table; it is hidden rather than removed while it does
      deleteItem: (id) => {
        const { menu, open } = get()
        const inUse = Object.values(open).some((bill) =>
          bill.lines.some((line) => line.itemId === id),
        )
        set({
          menu: inUse
            ? menu.map((item) => (item.id === id ? { ...item, hidden: true } : item))
            : menu.filter((item) => item.id !== id),
        })
      },

      setTableCount: (count) => {
        const { tables, open } = get()
        const wanted = Math.max(1, Math.min(60, count))
        const kept = tables.slice(0, wanted)
        // Never drop a table that still has a bill open
        const busy = tables.slice(wanted).filter((table) => open[table.id])
        const added = Array.from({ length: Math.max(0, wanted - tables.length) }, (_, i) => {
          const number = tables.length + i + 1
          return { id: `t${number}-${Date.now().toString(36)}`, number }
        })
        set({ tables: [...kept, ...busy, ...added] })
      },

      renameTable: (id, name) =>
        set({
          tables: get().tables.map((table) =>
            table.id === id ? { ...table, name: name.trim() || undefined } : table,
          ),
        }),

      setSettings: (settings) => set({ settings: { ...get().settings, ...settings } }),
    }),
    {
      name: 'pub',
      version: 3,
      storage: createJSONStorage(() => zustandStorage),
      migrate: (persisted) => {
        const state = persisted as PubState
        const fixed: Record<string, [string, string]> = {
          snails: ['🐌', '🐚'],
          icedTea: ['🧊', '🍵'],
          tiger: ['🥫', '🍺'],
          heineken: ['🥫', '🍺'],
        }
        return {
          ...state,
          expenses: state.expenses ?? [],
          settings: { ...DEFAULT_SETTINGS, ...state.settings },
          menu: state.menu?.map((item) => {
            const swap = item.preset ? fixed[item.preset] : undefined
            return swap && item.emoji === swap[0] ? { ...item, emoji: swap[1] } : item
          }),
        }
      },
    },
  ),
)
