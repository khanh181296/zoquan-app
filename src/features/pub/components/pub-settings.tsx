import { Minus, Plus } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { Icon, Text } from '@/components/ui'
import { cn } from '@/lib/utils'

import { useLabels } from '../names'
import { usePub } from '../store'

function Choice<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: readonly T[]
  onChange: (value: T) => void
  label: (value: T) => string
}) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {options.map((option) => (
        <Pressable
          key={String(option)}
          accessibilityRole="radio"
          accessibilityState={{ selected: option === value }}
          onPress={() => onChange(option)}
          className={cn(
            'rounded-full border-2 px-3.5 py-1.5',
            option === value ? 'border-primary bg-secondary' : 'border-border bg-card',
          )}
        >
          <Text className="font-sans-semibold text-sm">{label(option)}</Text>
        </Pressable>
      ))}
    </View>
  )
}

/** The place's own settings: how many tables, when to warn and when to sum up the night */
export function PubSettingsSection() {
  const { t } = useLabels()
  const tables = usePub((state) => state.tables.length)
  const settings = usePub((state) => state.settings)
  const { setSettings, setTableCount } = usePub.getState()

  return (
    <View className="gap-4 rounded-3xl border border-border bg-card p-4">
      <Text variant="h3">{t('pubSettings.title')}</Text>

      <View className="flex-row items-center gap-3">
        <Text className="flex-1 font-sans-semibold">{t('pubSettings.tables')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="−"
          onPress={() => setTableCount(tables - 1)}
          className="size-9 items-center justify-center rounded-full bg-muted active:scale-90"
        >
          <Icon as={Minus} size={16} />
        </Pressable>
        <Text testID="table-count" className="w-8 text-center font-sans-black text-lg">
          {tables}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="+"
          onPress={() => setTableCount(tables + 1)}
          className="size-9 items-center justify-center rounded-full bg-muted active:scale-90"
        >
          <Icon as={Plus} size={16} />
        </Pressable>
      </View>

      <View className="gap-2">
        <Text className="font-sans-semibold">{t('pubSettings.kegLow')}</Text>
        <Choice
          value={settings.kegLow}
          options={[0.1, 0.2, 0.3] as const}
          onChange={(kegLow) => setSettings({ kegLow })}
          label={(value) => `${Math.round(value * 100)}%`}
        />
      </View>

      <View className="gap-2">
        <Text className="font-sans-semibold">{t('pubSettings.longStay')}</Text>
        <Choice
          value={settings.longStayMin}
          options={[0, 120, 180, 240] as const}
          onChange={(longStayMin) => setSettings({ longStayMin })}
          label={(value) =>
            value ? t('pubSettings.hours', { count: value / 60 }) : t('pubSettings.off')
          }
        />
      </View>

      <View className="gap-2">
        <Text className="font-sans-semibold">{t('pubSettings.closing')}</Text>
        <Choice
          value={settings.closingTime}
          options={['22:00', '23:00', '23:30', '00:00', '01:00'] as const}
          onChange={(closingTime) => setSettings({ closingTime })}
          label={(value) => value}
        />
        <Text variant="caption" tone="muted">
          {t('pubSettings.closingHint')}
        </Text>
      </View>
    </View>
  )
}
