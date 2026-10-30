import * as Haptics from 'expo-haptics'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { Minus, Plus, Share2 } from 'lucide-react-native'
import { useMemo, useState } from 'react'
import { Platform, Pressable, View } from 'react-native'

import { toast } from '@/components/feedback'
import { SubScreen } from '@/components/layout/sub-screen'
import { Button, Icon, Input, SegmentedControl, Text } from '@/components/ui'
import {
  billSubtotal,
  billTotal,
  formatVnd,
  itemById,
  openDebts,
  type PayMethod,
  splitEvenly,
  useLabels,
  usePub,
} from '@/features/pub'
import { shareText } from '@/lib/share'
import { playEffect } from '@/lib/sound'
import { cn } from '@/lib/utils'

const DISCOUNTS = [0, 5, 10, 15, 20] as const

export default function CheckoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, itemLabel, tableLabel } = useLabels()
  const table = usePub((state) => state.tables.find((item) => item.id === id))
  const bill = usePub((state) => (id ? state.open[id] : undefined))
  const menu = usePub((state) => state.menu)
  const [percent, setPercent] = useState(0)
  const [people, setPeople] = useState(1)
  const [method, setMethod] = useState<PayMethod>('cash')
  const [debtor, setDebtor] = useState('')
  const sales = usePub((state) => state.sales)
  const regulars = useMemo(() => openDebts(sales).map((person) => person.name), [sales])
  if (!id || !table || !bill) return <Redirect href="/" />

  const name = tableLabel(table)
  const subtotal = billSubtotal(bill.lines, menu)
  const total = billTotal(subtotal, { percent })

  const billText = () =>
    [
      t('checkout.billTitle', { name }),
      '',
      ...bill.lines.flatMap((line) => {
        const item = itemById(menu, line.itemId)
        return item ? [`${line.qty} × ${itemLabel(item)}  ${formatVnd(item.price * line.qty)}`] : []
      }),
      '',
      `${t('checkout.subtotal')}: ${formatVnd(subtotal)}`,
      ...(percent ? [`${t('checkout.discount')}: -${percent}%`] : []),
      `${t('checkout.total')}: ${formatVnd(total)}`,
      ...(people > 1
        ? [t('checkout.perPerson', { amount: formatVnd(splitEvenly(total, people)) })]
        : []),
      '',
      t('checkout.billFooter'),
    ].join('\n')

  const share = async () => {
    const result = await shareText(billText())
    if (result === 'copied') toast.success(t('share.copied'))
  }

  const pay = () => {
    const sale = usePub.getState().checkout(id, { percent, method, debtor }, itemLabel, name)
    if (!sale) return
    if (Platform.OS !== 'web')
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    if (method === 'debt') {
      playEffect('add')
      toast.success(
        t('checkout.debted', { amount: formatVnd(sale.total), name: sale.debtor ?? name }),
      )
      router.dismissTo('/')
      return
    }
    playEffect('kaching')
    setTimeout(() => playEffect('cheers'), 450)
    toast.success(t('checkout.paid', { amount: formatVnd(sale.total), name }))
    router.dismissTo('/')
  }

  return (
    <SubScreen
      title={t('checkout.title', { name })}
      footer={
        <View className="gap-2 border-t border-border px-5 pb-6 pt-3">
          <Button
            size="lg"
            label={
              method === 'debt'
                ? t('checkout.debtConfirm', { amount: formatVnd(total) })
                : t('checkout.confirm', { amount: formatVnd(total) })
            }
            onPress={pay}
            testID="pay"
          />
          <Button
            variant="outline"
            icon={Share2}
            label={t('checkout.share')}
            onPress={() => void share()}
          />
        </View>
      }
    >
      <View className="gap-2 rounded-3xl border border-border bg-card p-4">
        {bill.lines.map((line) => {
          const item = itemById(menu, line.itemId)
          if (!item) return null
          return (
            <View key={line.itemId} className="flex-row gap-2">
              <Text className="w-8 font-sans-bold">{line.qty}×</Text>
              <Text className="flex-1" numberOfLines={1}>
                {itemLabel(item)}
              </Text>
              <Text className="font-sans-semibold">{formatVnd(item.price * line.qty)}</Text>
            </View>
          )
        })}
        <View className="my-1 h-px bg-border" />
        <View className="flex-row justify-between">
          <Text tone="muted">{t('checkout.subtotal')}</Text>
          <Text className="font-sans-semibold">{formatVnd(subtotal)}</Text>
        </View>
      </View>

      <View className="gap-2">
        <Text variant="label">{t('checkout.discount')}</Text>
        <View className="flex-row gap-2">
          {DISCOUNTS.map((value) => (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ selected: percent === value }}
              onPress={() => setPercent(value)}
              className={cn(
                'flex-1 items-center rounded-xl border-2 py-2',
                percent === value ? 'border-primary bg-secondary' : 'border-border bg-card',
              )}
            >
              <Text className="font-sans-bold">{value ? `${value}%` : t('checkout.none')}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View className="gap-2">
        <Text variant="label">{t('checkout.method')}</Text>
        <SegmentedControl
          value={method}
          onChange={setMethod}
          options={[
            { value: 'cash', label: t('checkout.cash') },
            { value: 'transfer', label: t('checkout.transfer') },
            { value: 'debt', label: t('checkout.debt') },
          ]}
        />
      </View>

      {method === 'debt' && (
        <View className="gap-2">
          <Input
            label={t('checkout.debtor')}
            hint={t('checkout.debtorHint')}
            value={debtor}
            onChangeText={setDebtor}
            placeholder={name}
            maxLength={40}
            testID="debtor"
          />
          {regulars.length > 0 && (
            <View className="flex-row flex-wrap gap-2">
              {regulars.slice(0, 8).map((person) => (
                <Pressable
                  key={person}
                  accessibilityRole="button"
                  onPress={() => setDebtor(person)}
                  className={cn(
                    'rounded-full border px-3 py-1.5',
                    debtor === person ? 'border-primary bg-secondary' : 'border-border bg-muted',
                  )}
                >
                  <Text className="font-sans-semibold text-sm">{person}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}

      <View className="flex-row items-center gap-3 rounded-2xl bg-muted p-3">
        <Text variant="label" className="flex-1">
          {t('checkout.split')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="−"
          onPress={() => setPeople((value) => Math.max(1, value - 1))}
          className="size-9 items-center justify-center rounded-full bg-card active:scale-90"
        >
          <Icon as={Minus} size={16} />
        </Pressable>
        <Text className="w-20 text-center font-sans-bold">
          {t('checkout.people', { count: people })}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="+"
          onPress={() => setPeople((value) => Math.min(30, value + 1))}
          className="size-9 items-center justify-center rounded-full bg-card active:scale-90"
        >
          <Icon as={Plus} size={16} />
        </Pressable>
      </View>

      <View className="items-center gap-1 rounded-3xl bg-wood p-5">
        <Text className="font-sans-medium text-xs uppercase tracking-widest text-foam/70">
          {t('checkout.total')}
        </Text>
        <Text testID="pay-total" className="font-sans-black text-4xl leading-[48px] text-beer">
          {formatVnd(total)}
        </Text>
        {people > 1 ? (
          <Text className="font-sans-semibold text-foam">
            {t('checkout.perPerson', { amount: formatVnd(splitEvenly(total, people)) })}
          </Text>
        ) : null}
      </View>
    </SubScreen>
  )
}
