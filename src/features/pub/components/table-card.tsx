import { router } from 'expo-router'
import { Pressable, View } from 'react-native'
import Svg, { Path, Rect } from 'react-native-svg'

import { Text } from '@/components/ui'
import { useThemeColors } from '@/lib/theme'

import {
  billSubtotal,
  type MenuItem,
  minutesOpen,
  type OpenBill,
  shortVnd,
  type Table,
} from '../logic'
import { useLabels } from '../names'

/** A blue plastic bia hơi stool, drawn for free tables */
export function Stool({ size = 34 }: { size?: number }) {
  const { colors } = useThemeColors()
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Rect x={6} y={8} width={28} height={6} rx={3} fill={colors.stool} />
      <Path
        d="M9 14 L6 36 M31 14 L34 36 M14 14 L13 30 M26 14 L27 30"
        stroke={colors.stool}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <Path d="M8 26 H32" stroke={colors.stool} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  )
}

/**
 * One table on the floor plan: free tables show a stool; a sitting table is a glass of beer
 * that fills as the evening goes on, with the running bill and how long they have sat.
 */
export function TableCard({
  table,
  bill,
  menu,
  longStayMin,
  now,
}: {
  table: Table
  bill?: OpenBill
  menu: readonly MenuItem[]
  longStayMin: number
  now: number
}) {
  const { colors } = useThemeColors()
  const { tableLabel, durationLabel, t } = useLabels()
  const name = tableLabel(table)
  const minutes = bill ? minutesOpen(bill, now) : 0
  const long = !!bill && longStayMin > 0 && minutes >= longStayMin
  // The beer rises over the first three hours
  const level = bill ? Math.min(1, 0.18 + minutes / 180) : 0
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        bill
          ? `${name}, ${shortVnd(billSubtotal(bill.lines, menu))}`
          : `${name}, ${t('tables.free')}`
      }
      testID={`table-${table.id}`}
      onPress={() => router.push({ pathname: '/table/[id]', params: { id: table.id } })}
      className="aspect-[4/5] w-[31.5%] active:scale-95"
    >
      <View
        style={{
          flex: 1,
          borderRadius: 20,
          overflow: 'hidden',
          backgroundColor: bill ? colors.card : colors.muted,
          borderWidth: 2,
          borderColor: long ? colors.lantern : bill ? colors.beer : colors.border,
        }}
      >
        {bill && (
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: `${level * 100}%`,
              backgroundColor: long ? colors.lantern : colors.beer,
              opacity: 0.9,
            }}
          >
            <View style={{ height: 8, backgroundColor: colors.foam, opacity: 0.95 }} />
          </View>
        )}
        <View style={{ flex: 1, padding: 10, justifyContent: 'space-between' }}>
          <Text className="font-sans-black text-base" numberOfLines={1}>
            {name}
          </Text>
          {bill ? (
            <View style={{ gap: 2 }}>
              <Text className="font-sans-black text-lg text-foreground" numberOfLines={1}>
                {shortVnd(billSubtotal(bill.lines, menu))}
              </Text>
              <Text className="font-sans-semibold text-[11px] text-foreground/80" numberOfLines={1}>
                ⏱ {durationLabel(minutes)}
              </Text>
            </View>
          ) : (
            <View style={{ alignItems: 'center', gap: 2 }}>
              <Stool />
              <Text variant="caption" tone="muted">
                {t('tables.free')}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  )
}
