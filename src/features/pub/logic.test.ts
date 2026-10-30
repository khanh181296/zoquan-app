import {
  billSubtotal,
  billTotal,
  businessDay,
  crossedLow,
  dayReport,
  DEFAULT_MENU,
  draughtMl,
  glassesLeft,
  openDebts,
  revenueByDay,
  type Sale,
  shortVnd,
  splitEvenly,
} from './logic'

const menu = DEFAULT_MENU

describe('bills', () => {
  const lines = [
    { itemId: 'glass', qty: 6 },
    { itemId: 'peanuts', qty: 1 },
    { itemId: 'squid', qty: 1 },
  ]

  it('adds up a table', () => {
    expect(billSubtotal(lines, menu)).toBe(6 * 15000 + 20000 + 120000)
  })

  it('takes a percentage or a fixed discount and never goes below zero', () => {
    expect(billTotal(230000, { percent: 10 })).toBe(207000)
    expect(billTotal(230000, { amount: 30000 })).toBe(200000)
    expect(billTotal(20000, { amount: 50000 })).toBe(0)
  })

  it('splits evenly, rounding each share up to a thousand', () => {
    expect(splitEvenly(230000, 3)).toBe(77000)
    expect(splitEvenly(230000, 0)).toBe(230000)
  })

  it('counts draught beer poured', () => {
    expect(draughtMl([...lines, { itemId: 'jug', qty: 2 }], menu)).toBe(6 * 300 + 2000)
  })

  it('writes short đồng amounts', () => {
    expect(shortVnd(15000)).toBe('15k')
    expect(shortVnd(1200000)).toBe('1,2tr')
    expect(shortVnd(3000000)).toBe('3tr')
  })
})

describe('kegs', () => {
  it('knows when a pour crosses the low line', () => {
    expect(crossedLow(23000, 24100, 30000, 0.2)).toBe(true)
    expect(crossedLow(24100, 24400, 30000, 0.2)).toBe(false)
    expect(crossedLow(1000, 1300, 30000, 0.2)).toBe(false)
  })

  it('counts glasses left', () => {
    expect(glassesLeft({ id: 'k', sizeMl: 30000, pouredMl: 27000, tappedAt: 0 })).toBe(10)
  })
})

describe('reports', () => {
  const at = (iso: string) => new Date(iso).getTime()
  const sale = (closedAt: string, total: number, method: Sale['method'] = 'cash'): Sale => ({
    id: closedAt,
    table: 'Bàn 1',
    openedAt: at(closedAt) - 3_600_000,
    closedAt: at(closedAt),
    lines: [
      { itemId: 'glass', label: 'Cốc bia hơi', price: 15000, qty: 4, category: 'beer' },
      { itemId: 'peanuts', label: 'Lạc rang', price: 20000, qty: 1, category: 'food' },
    ],
    subtotal: 80000,
    discount: 80000 - total,
    total,
    method,
  })

  it('counts a bill paid after midnight for the night before', () => {
    expect(businessDay(at('2026-10-31T01:30:00'))).toBe('2026-10-30')
    expect(businessDay(at('2026-10-31T07:00:00'))).toBe('2026-10-31')
  })

  it('sums a business day', () => {
    const sales = [
      sale('2026-10-30T18:00:00', 80000),
      sale('2026-10-30T22:00:00', 70000, 'transfer'),
      sale('2026-10-31T01:00:00', 80000),
      sale('2026-10-29T20:00:00', 999000),
    ]
    const report = dayReport(sales, '2026-10-30', menu)
    expect(report.revenue).toBe(230000)
    expect(report.bills).toBe(3)
    expect(report.transfer).toBe(70000)
    expect(report.cash).toBe(160000)
    expect(report.discount).toBe(10000)
    expect(report.beerLitres).toBe(3.6)
    expect(report.top[0]).toMatchObject({ itemId: 'glass', qty: 12 })
    expect(report.byHour[22]).toBe(70000)
  })

  it('lists revenue for recent days', () => {
    const now = at('2026-10-30T20:00:00')
    const days = revenueByDay([sale('2026-10-30T18:00:00', 80000)], 7, now)
    expect(days).toHaveLength(7)
    expect(days.at(-1)).toEqual({ day: '2026-10-30', revenue: 80000 })
  })
})

describe('openDebts', () => {
  it('groups unpaid tabs by person, ignoring paid ones', () => {
    const base = { openedAt: 0, closedAt: 0, lines: [], subtotal: 0, discount: 0 }
    const debts = openDebts([
      { ...base, id: 'a', table: 'B1', total: 100, method: 'debt', debtor: 'Tuấn' },
      { ...base, id: 'b', table: 'B2', total: 50, method: 'debt', debtor: 'tuấn' },
      { ...base, id: 'c', table: 'B3', total: 500, method: 'debt', debtor: 'Hùng', settledAt: 1 },
      { ...base, id: 'd', table: 'B4', total: 70, method: 'cash' },
    ])
    expect(debts).toHaveLength(1)
    expect(debts[0]).toMatchObject({ name: 'Tuấn', total: 150 })
  })
})
