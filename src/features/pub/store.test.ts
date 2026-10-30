import { DEFAULT_SETTINGS, usePub } from './store'

const reset = () =>
  usePub.setState({
    open: {},
    sales: [],
    keg: { id: 'k', sizeMl: 30000, pouredMl: 22000, tappedAt: 0 },
    settings: DEFAULT_SETTINGS,
  })

describe('pub store', () => {
  beforeEach(reset)

  it('opens a table on the first order and pours draught from the keg', () => {
    usePub.getState().order('t1', 'glass', 1, 1000)
    usePub.getState().order('t1', 'glass', 1, 2000)
    const { open, keg } = usePub.getState()
    expect(open.t1).toMatchObject({ openedAt: 1000, lines: [{ itemId: 'glass', qty: 2 }] })
    expect(keg!.pouredMl).toBe(22600)
  })

  it('warns once when the keg runs low', () => {
    // 30 L keg with 6.1 L left after the jug; the low line is 6 L
    usePub.setState({ keg: { id: 'k', sizeMl: 30000, pouredMl: 22900, tappedAt: 0 } })
    const { order } = usePub.getState()
    expect(order('t1', 'jug', 1).kegLow).toBe(false)
    expect(order('t1', 'glass', 1).kegLow).toBe(true)
    expect(order('t1', 'glass', 1).kegLow).toBe(false)
  })

  it('takes beer back off the keg and closes an empty table', () => {
    const { order } = usePub.getState()
    order('t2', 'glass', 1)
    order('t2', 'glass', -1)
    expect(usePub.getState().open.t2).toBeUndefined()
    expect(usePub.getState().keg!.pouredMl).toBe(22000)
  })

  it('checks a table out into a sale with the discount', () => {
    const { order, checkout } = usePub.getState()
    order('t3', 'glass', 4)
    order('t3', 'peanuts', 1)
    const sale = checkout(
      't3',
      { percent: 10, method: 'transfer' },
      (item) => item.preset ?? '',
      'Bàn 3',
      5000,
    )
    expect(sale).toMatchObject({
      table: 'Bàn 3',
      subtotal: 80000,
      total: 72000,
      discount: 8000,
      method: 'transfer',
    })
    expect(usePub.getState().open.t3).toBeUndefined()
    expect(usePub.getState().sales).toHaveLength(1)
  })

  it('moves a bill to a free table only', () => {
    const { order, moveTable } = usePub.getState()
    order('t1', 'glass', 1)
    order('t2', 'glass', 1)
    expect(moveTable('t1', 't2')).toBe(false)
    expect(moveTable('t1', 't5')).toBe(true)
    expect(usePub.getState().open.t5).toBeDefined()
  })

  it('hides a menu item still on a table instead of deleting it', () => {
    usePub.getState().order('t1', 'squid', 1)
    usePub.getState().deleteItem('squid')
    expect(usePub.getState().menu.find((item) => item.id === 'squid')?.hidden).toBe(true)
    usePub.getState().deleteItem('corn')
    expect(usePub.getState().menu.find((item) => item.id === 'corn')).toBeUndefined()
  })
})
