import { useFocusEffect } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { dialog } from '@/components/feedback'
import { Text } from '@/components/ui'
import {
  businessDay,
  dayReport,
  formatVnd,
  revenueByDay,
  shortVnd,
  useLabels,
  usePub,
} from '@/features/pub'
import { useThemeColors } from '@/lib/theme'

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-[47%] flex-1 gap-0.5 rounded-2xl border border-border bg-card p-3">
      <Text variant="caption" tone="muted">
        {label}
      </Text>
      <Text className="font-sans-black text-lg" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  )
}

export default function ReportScreen() {
  const { t, locale } = useLabels()
  const { colors } = useThemeColors()
  const sales = usePub((state) => state.sales)
  const menu = usePub((state) => state.menu)
  const dayStart = usePub((state) => state.settings.dayStartHour)
  // Re-read the clock each time the tab is opened, so a new business day shows up
  const [now, setNow] = useState(() => Date.now())
  useFocusEffect(useCallback(() => setNow(Date.now()), []))
  const today = businessDay(now, dayStart)
  const report = useMemo(() => dayReport(sales, today, menu), [sales, today, menu])
  const week = useMemo(() => revenueByDay(sales, 7, now), [sales, now])
  const best = Math.max(1, ...week.map((day) => day.revenue))
  const todaySales = sales
    .filter((sale) => businessDay(sale.closedAt, dayStart) === today)
    .sort((a, b) => b.closedAt - a.closedAt)

  const remove = async (id: string) => {
    const ok = await dialog.confirm({
      title: t('report.deleteSale'),
      message: t('report.deleteSaleMessage'),
      confirmLabel: t('common.delete'),
      destructive: true,
    })
    if (ok) usePub.getState().removeSale(id)
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-4 px-4 pb-8 pt-2">
        <Text variant="h1">{t('report.title')}</Text>

        <View className="gap-1 rounded-3xl bg-wood p-5">
          <Text className="font-sans-medium text-xs uppercase tracking-widest text-foam/70">
            {t('report.today')}
          </Text>
          <Text
            testID="report-revenue"
            className="font-sans-black text-4xl leading-[48px] text-beer"
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatVnd(report.revenue)}
          </Text>
          <Text className="font-sans-semibold text-foam/85">
            {t('report.bills', { count: report.bills })}
          </Text>
        </View>

        {report.bills === 0 ? (
          <Text tone="muted" className="text-center">
            {t('report.empty')}
          </Text>
        ) : (
          <>
            <View className="flex-row flex-wrap gap-2.5">
              <Stat label={t('report.average')} value={formatVnd(report.averageBill)} />
              <Stat label={t('report.beer')} value={t('report.litres', { l: report.beerLitres })} />
              <Stat label={t('report.cash')} value={formatVnd(report.cash)} />
              <Stat label={t('report.transfer')} value={formatVnd(report.transfer)} />
              {report.discount > 0 && (
                <Stat label={t('report.discount')} value={formatVnd(report.discount)} />
              )}
            </View>

            <View className="gap-2 rounded-3xl border border-border bg-card p-4">
              <Text variant="h3">{t('report.top')}</Text>
              {report.top.map((entry, index) => (
                <View key={entry.itemId} className="flex-row items-center gap-3">
                  <Text className="w-5 font-sans-black text-primary">{index + 1}</Text>
                  <Text className="flex-1 font-sans-semibold" numberOfLines={1}>
                    {entry.label}
                  </Text>
                  <Text tone="muted">{t('report.sold', { count: entry.qty })}</Text>
                  <Text className="w-16 text-right font-sans-bold">{shortVnd(entry.amount)}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        <View className="gap-3 rounded-3xl border border-border bg-card p-4">
          <Text variant="h3">{t('report.week')}</Text>
          <View className="h-36 flex-row items-end justify-between gap-2">
            {week.map((day) => (
              <View key={day.day} className="flex-1 items-center gap-1">
                <Text
                  className="font-sans-semibold text-[10px] text-muted-foreground"
                  numberOfLines={1}
                >
                  {day.revenue ? shortVnd(day.revenue) : ''}
                </Text>
                <View className="h-24 w-full justify-end overflow-hidden rounded-lg bg-muted">
                  <View
                    style={{
                      height: `${(day.revenue / best) * 100}%`,
                      backgroundColor: day.day === today ? colors.beer : colors.primary,
                      opacity: day.day === today ? 1 : 0.55,
                    }}
                  />
                </View>
                <Text variant="caption" tone="muted">
                  {new Date(`${day.day}T12:00:00`).toLocaleDateString(locale, {
                    weekday: 'narrow',
                  })}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {todaySales.length > 0 && (
          <View className="gap-2">
            <Text variant="h3">{t('report.history')}</Text>
            {todaySales.map((sale) => (
              <Pressable
                key={sale.id}
                accessibilityRole="button"
                onLongPress={() => void remove(sale.id)}
                className="flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3"
              >
                <View className="flex-1">
                  <Text className="font-sans-bold">{sale.table}</Text>
                  <Text variant="caption" tone="muted">
                    {new Date(sale.closedAt).toLocaleTimeString(locale, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    · {sale.method === 'cash' ? t('checkout.cash') : t('checkout.transfer')}
                  </Text>
                </View>
                <Text className="font-sans-black text-primary">{formatVnd(sale.total)}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
