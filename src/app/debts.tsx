import { useMemo } from 'react'
import { View } from 'react-native'

import { dialog, toast } from '@/components/feedback'
import { SubScreen } from '@/components/layout/sub-screen'
import { Button, Text } from '@/components/ui'
import { formatVnd, openDebts, useLabels, usePub } from '@/features/pub'
import { playEffect } from '@/lib/sound'

const dayMonth = (ms: number) => {
  const date = new Date(ms)
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** Regulars' tabs: who owes what, since when, and marking them paid */
export default function DebtsScreen() {
  const { t, locale } = useLabels()
  const sales = usePub((state) => state.sales)
  const debts = useMemo(() => openDebts(sales), [sales])
  const total = debts.reduce((sum, person) => sum + person.total, 0)

  const settle = async (person: (typeof debts)[number], method: 'cash' | 'transfer') => {
    const amount = formatVnd(person.total)
    const ok = await dialog.confirm({
      title: t('debts.confirm', { name: person.name, amount }),
      confirmLabel: method === 'cash' ? t('debts.payCash') : t('debts.payTransfer'),
    })
    if (!ok) return
    usePub.getState().settleDebt(
      person.sales.map((sale) => sale.id),
      method,
    )
    playEffect('kaching')
    toast.success(t('debts.paid', { name: person.name, amount }))
  }

  return (
    <SubScreen title={t('debts.title')}>
      <View className="gap-1 rounded-3xl bg-wood p-5">
        <Text className="font-sans-medium text-xs uppercase tracking-widest text-foam/70">
          {t('debts.total')}
        </Text>
        <Text testID="debts-total" className="font-sans-black text-4xl leading-[48px] text-beer">
          {formatVnd(total)}
        </Text>
      </View>

      {debts.length === 0 ? (
        <Text tone="muted" className="text-center">
          {t('debts.empty')}
        </Text>
      ) : (
        debts.map((person) => {
          const since = Math.min(...person.sales.map((sale) => sale.closedAt))
          return (
            <View key={person.name} className="gap-3 rounded-3xl border border-border bg-card p-4">
              <View className="flex-row items-start gap-3">
                <View className="flex-1">
                  <Text className="font-sans-bold text-lg" numberOfLines={1}>
                    {person.name}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {t('debts.bills', { count: person.sales.length })} ·{' '}
                    {t('debts.since', {
                      date: dayMonth(since),
                    })}
                  </Text>
                </View>
                <Text className="font-sans-black text-lg text-lantern">
                  {formatVnd(person.total)}
                </Text>
              </View>
              {person.sales.map((sale) => (
                <View key={sale.id} className="flex-row justify-between">
                  <Text variant="caption" tone="muted">
                    {new Date(sale.closedAt).toLocaleTimeString(locale, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    {dayMonth(sale.closedAt)} · {sale.table}
                  </Text>
                  <Text variant="caption" className="font-sans-semibold">
                    {formatVnd(sale.total)}
                  </Text>
                </View>
              ))}
              <View className="flex-row gap-2">
                <Button
                  className="flex-1"
                  size="sm"
                  label={t('debts.payCash')}
                  onPress={() => void settle(person, 'cash')}
                />
                <Button
                  className="flex-1"
                  size="sm"
                  variant="outline"
                  label={t('debts.payTransfer')}
                  onPress={() => void settle(person, 'transfer')}
                />
              </View>
            </View>
          )
        })
      )}
    </SubScreen>
  )
}
