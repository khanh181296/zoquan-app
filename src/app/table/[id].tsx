import * as Haptics from 'expo-haptics'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { ArrowLeft, ArrowRightLeft, Minus, Plus, X } from 'lucide-react-native'
import { useRef, useState } from 'react'
import { Platform, Pressable, ScrollView, View } from 'react-native'
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'

import { dialog, toast } from '@/components/feedback'
import { Button, Icon, SegmentedControl, Sheet, type SheetRef, Text } from '@/components/ui'
import {
  alertKegLow,
  billSubtotal,
  CATEGORIES,
  type Category,
  formatVnd,
  itemById,
  type MenuItem,
  minutesOpen,
  shortVnd,
  useLabels,
  usePub,
} from '@/features/pub'
import { playEffect } from '@/lib/sound'
import { cn } from '@/lib/utils'

/** The sound of serving an item: draught pours, bottles pop, the rest clinks */
const serveSound = (item: MenuItem) =>
  item.kegMl ? 'pour' : item.category === 'beer' ? 'cap' : item.category === 'food' ? 'add' : 'tap'

export default function TableScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, itemLabel, tableLabel, durationLabel } = useLabels()
  const table = usePub((state) => state.tables.find((item) => item.id === id))
  const tables = usePub((state) => state.tables)
  const bill = usePub((state) => (id ? state.open[id] : undefined))
  const open = usePub((state) => state.open)
  const menu = usePub((state) => state.menu)
  const [category, setCategory] = useState<Category>('beer')
  const moveRef = useRef<SheetRef>(null)
  if (!table || !id) return <Redirect href="/" />

  const name = tableLabel(table)
  const lines = bill?.lines ?? []
  const subtotal = billSubtotal(lines, menu)
  const items = menu.filter((item) => item.category === category && !item.hidden)

  const change = (item: MenuItem, delta: number) => {
    if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    if (delta > 0) playEffect(serveSound(item))
    const { kegLow } = usePub.getState().order(id, item.id, delta)
    if (kegLow) {
      toast.info(t('keg.low'))
      alertKegLow()
    }
  }

  const clear = async () => {
    const ok = await dialog.confirm({
      title: t('order.clearConfirm', { name }),
      message: t('order.clearMessage'),
      confirmLabel: t('order.clear'),
      destructive: true,
    })
    if (!ok) return
    usePub.getState().clearTable(id)
    router.back()
  }

  const moveTo = async (to: string) => {
    moveRef.current?.dismiss()
    const target = tables.find((item) => item.id === to)
    if (open[to]) {
      const ok = await dialog.confirm({
        title: t('order.mergeConfirm', { from: name, to: tableLabel(target) }),
        message: t('order.mergeMessage'),
        confirmLabel: t('order.merge', { name: tableLabel(target) }),
      })
      if (!ok) return
    }
    const result = usePub.getState().moveTable(id, to)
    if (!result) return
    toast.success(
      t(result === 'merged' ? 'order.merged' : 'order.moved', { name: tableLabel(target) }),
    )
    router.replace({ pathname: '/table/[id]', params: { id: to } })
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center gap-3 px-4 pb-2 pt-1">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
          className="size-11 items-center justify-center rounded-full bg-muted active:scale-90"
        >
          <Icon as={ArrowLeft} size={22} />
        </Pressable>
        <View className="flex-1">
          <Text variant="h2" numberOfLines={1}>
            {name}
          </Text>
          {bill ? (
            <Text variant="caption" tone="muted">
              {t('order.sitting', { time: durationLabel(minutesOpen(bill)) })}
            </Text>
          ) : null}
        </View>
        {bill ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('order.move')}
              onPress={() => moveRef.current?.present()}
              className="size-11 items-center justify-center rounded-full bg-muted active:scale-90"
            >
              <Icon as={ArrowRightLeft} size={20} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('order.clear')}
              onPress={() => void clear()}
              className="size-11 items-center justify-center rounded-full bg-muted active:scale-90"
            >
              <Icon as={X} size={20} color="destructive" />
            </Pressable>
          </>
        ) : null}
      </View>

      <View className="px-4 pb-2">
        <SegmentedControl
          value={category}
          onChange={setCategory}
          options={CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) }))}
        />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="flex-row flex-wrap justify-between gap-y-2.5 px-4 pb-4"
      >
        {items.map((item) => {
          const qty = lines.find((line) => line.itemId === item.id)?.qty ?? 0
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={t('order.add', { name: itemLabel(item) })}
              testID={`add-${item.id}`}
              onPress={() => change(item, 1)}
              onLongPress={() => qty && change(item, -1)}
              className={cn(
                'w-[48.5%] gap-1 rounded-2xl border-2 p-3 active:scale-95',
                qty ? 'border-beer bg-secondary' : 'border-border bg-card',
              )}
            >
              <View className="flex-row items-start justify-between">
                <Text className="text-3xl leading-10">{item.emoji}</Text>
                {qty ? (
                  <Animated.View entering={FadeIn} key={qty}>
                    <View className="min-w-7 items-center rounded-full bg-lantern px-2 py-0.5">
                      <Text className="font-sans-black text-sm text-white">{qty}</Text>
                    </View>
                  </Animated.View>
                ) : null}
              </View>
              <Text className="font-sans-bold text-sm leading-5" numberOfLines={2}>
                {itemLabel(item)}
              </Text>
              <Text className="font-sans-black text-primary">{shortVnd(item.price)}</Text>
            </Pressable>
          )
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('menu.addNew')}
          testID="order-new-item"
          onPress={() => router.push({ pathname: '/item', params: { category, table: id } })}
          className="w-[48.5%] items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-primary/60 p-3 active:scale-95"
        >
          <Icon as={Plus} size={26} color="primary" />
          <Text className="font-sans-bold text-sm text-primary">{t('menu.addNew')}</Text>
        </Pressable>
      </ScrollView>

      <View className="gap-2 rounded-t-3xl border-t border-border bg-card px-4 pb-6 pt-3">
        <Text variant="label" tone="muted">
          {t('order.bill')}
        </Text>
        {lines.length ? (
          <ScrollView style={{ maxHeight: 170 }}>
            {lines.map((line) => {
              const item = itemById(menu, line.itemId)
              if (!item) return null
              return (
                <Animated.View key={line.itemId} layout={LinearTransition}>
                  <View className="flex-row items-center gap-2 py-1">
                    <Text className="flex-1 font-sans-semibold" numberOfLines={1}>
                      {item.emoji} {itemLabel(item)}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('order.remove', { name: itemLabel(item) })}
                      onPress={() => change(item, -1)}
                      hitSlop={6}
                      className="size-8 items-center justify-center rounded-full bg-muted active:scale-90"
                    >
                      <Icon as={Minus} size={16} />
                    </Pressable>
                    <Text className="w-7 text-center font-sans-black">{line.qty}</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('order.add', { name: itemLabel(item) })}
                      onPress={() => change(item, 1)}
                      hitSlop={6}
                      className="size-8 items-center justify-center rounded-full bg-muted active:scale-90"
                    >
                      <Icon as={Plus} size={16} />
                    </Pressable>
                    <Text className="w-20 text-right font-sans-bold">
                      {shortVnd(item.price * line.qty)}
                    </Text>
                  </View>
                </Animated.View>
              )
            })}
          </ScrollView>
        ) : (
          <Text tone="muted">{t('order.empty')}</Text>
        )}
        <View className="flex-row items-center justify-between pt-1">
          <Text className="font-sans-bold text-base">{t('order.total')}</Text>
          <Text testID="bill-total" className="font-sans-black text-2xl text-primary">
            {formatVnd(subtotal)}
          </Text>
        </View>
        <Button
          size="lg"
          label={t('order.checkout')}
          disabled={!lines.length}
          onPress={() => router.push({ pathname: '/checkout/[id]', params: { id } })}
          testID="checkout"
        />
      </View>

      <Sheet ref={moveRef} title={t('order.moveTo')}>
        <View className="flex-row flex-wrap gap-2 px-4 pb-2">
          {tables
            .filter((item) => item.id !== id)
            .map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => void moveTo(item.id)}
                className={cn(
                  'rounded-full border px-4 py-2 active:opacity-70',
                  open[item.id] ? 'border-beer bg-secondary' : 'border-border bg-muted',
                )}
              >
                <Text className="font-sans-semibold">
                  {tableLabel(item)}
                  {open[item.id] ? ` · ${t('order.sittingTag')}` : ''}
                </Text>
              </Pressable>
            ))}
        </View>
      </Sheet>
    </SafeAreaView>
  )
}
