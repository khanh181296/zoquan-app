import { useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Text } from '@/components/ui'
import {
  billSubtotal,
  businessDay,
  dayReport,
  formatVnd,
  TableCard,
  useLabels,
  usePub,
} from '@/features/pub'
import { useThemeColors } from '@/lib/theme'

/** Ticks twice a minute so sitting times stay current */
function useMinute() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])
  return now
}

export default function TablesScreen() {
  const { t } = useLabels()
  const { colors } = useThemeColors()
  const tables = usePub((state) => state.tables)
  const open = usePub((state) => state.open)
  const menu = usePub((state) => state.menu)
  const sales = usePub((state) => state.sales)
  const settings = usePub((state) => state.settings)
  const now = useMinute()
  const busy = Object.keys(open).length
  const openTotal = Object.values(open).reduce(
    (sum, bill) => sum + billSubtotal(bill.lines, menu),
    0,
  )
  const today = dayReport(sales, businessDay(now, settings.dayStartHour), menu)

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-4 px-4 pb-8 pt-2">
        <View className="flex-row items-end justify-between">
          <Text variant="h1">{t('tables.title')}</Text>
          <Text variant="label" tone="muted">
            {t('tables.summary', { busy, total: tables.length })}
          </Text>
        </View>

        <View
          style={{
            borderRadius: 24,
            backgroundColor: colors.wood,
            padding: 16,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              position: 'absolute',
              right: -20,
              top: -30,
              width: 120,
              height: 120,
              borderRadius: 60,
              backgroundColor: colors.beer,
              opacity: 0.18,
            }}
          />
          <View className="flex-row justify-between gap-3">
            <View className="flex-1">
              <Text className="font-sans-medium text-xs uppercase tracking-widest text-foam/70">
                {t('report.today')}
              </Text>
              <Text
                className="font-sans-black text-3xl leading-10 text-beer"
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {formatVnd(today.revenue)}
              </Text>
              <Text className="font-sans-medium text-xs text-foam/80">
                {t('report.bills', { count: today.bills })}
              </Text>
            </View>
            <View className="items-end justify-end">
              <Text className="font-sans-black text-xl text-foam">{busy}</Text>
              <Text className="font-sans-medium text-xs text-foam/70">
                {t('tables.openTotal', { amount: formatVnd(openTotal) })}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row flex-wrap justify-between gap-y-3">
          {tables.map((table) => (
            <TableCard
              key={table.id}
              table={table}
              bill={open[table.id]}
              menu={menu}
              longStayMin={settings.longStayMin}
              now={now}
            />
          ))}
          {/* Keep the last row aligned left */}
          {Array.from({ length: (3 - (tables.length % 3)) % 3 }, (_, i) => (
            <View key={`pad-${i}`} className="w-[31.5%]" />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
