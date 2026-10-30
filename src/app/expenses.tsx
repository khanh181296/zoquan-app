import { Trash2 } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { dialog } from '@/components/feedback'
import { SubScreen } from '@/components/layout/sub-screen'
import { Button, Icon, Input, Text } from '@/components/ui'
import { businessDay, formatVnd, useLabels, usePub } from '@/features/pub'
import { playEffect } from '@/lib/sound'

const PRESETS = ['keg', 'ice', 'veg', 'food', 'charcoal', 'gas', 'wage', 'power', 'rent'] as const

const digits = (text: string) => Number(text.replace(/\D/g, '')) || 0

/** What went out of the till today, so the report shows a real profit */
export default function ExpensesScreen() {
  const { t, locale } = useLabels()
  const expenses = usePub((state) => state.expenses)
  const dayStart = usePub((state) => state.settings.dayStartHour)
  const [label, setLabel] = useState('')
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string>()
  const [today] = useState(() => businessDay(Date.now(), dayStart))
  const list = expenses
    .filter((expense) => businessDay(expense.at, dayStart) === today)
    .sort((a, b) => b.at - a.at)
  const total = list.reduce((sum, expense) => sum + expense.amount, 0)

  const add = () => {
    if (!label.trim() || digits(amount) <= 0) {
      setError(t('expenses.invalid'))
      return
    }
    usePub.getState().addExpense(label, digits(amount))
    playEffect('add')
    setLabel('')
    setAmount('')
  }

  const remove = async (id: string) => {
    const ok = await dialog.confirm({
      title: t('expenses.delete'),
      confirmLabel: t('common.delete'),
      destructive: true,
    })
    if (ok) usePub.getState().removeExpense(id)
  }

  return (
    <SubScreen title={t('expenses.title')}>
      <View className="gap-1 rounded-3xl bg-wood p-5">
        <Text className="font-sans-medium text-xs uppercase tracking-widest text-foam/70">
          {t('report.expenses')}
        </Text>
        <Text testID="expenses-total" className="font-sans-black text-4xl leading-[48px] text-beer">
          {formatVnd(total)}
        </Text>
      </View>

      <View className="gap-3 rounded-3xl border border-border bg-card p-4">
        <Text variant="label">{t('expenses.quick')}</Text>
        <View className="flex-row flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <Pressable
              key={preset}
              accessibilityRole="button"
              onPress={() => {
                setLabel(t(`expenses.presets.${preset}`))
                setError(undefined)
              }}
              className="rounded-full border border-border bg-muted px-3 py-1.5 active:opacity-70"
            >
              <Text className="font-sans-semibold text-sm">{t(`expenses.presets.${preset}`)}</Text>
            </Pressable>
          ))}
        </View>
        <Input
          label={t('expenses.label')}
          value={label}
          onChangeText={(value) => {
            setLabel(value)
            setError(undefined)
          }}
          maxLength={40}
          testID="expense-label"
        />
        <Input
          label={t('expenses.amount')}
          value={amount}
          onChangeText={(value) => {
            setAmount(value.replace(/\D/g, ''))
            setError(undefined)
          }}
          keyboardType="number-pad"
          hint={digits(amount) ? formatVnd(digits(amount)) : undefined}
          error={error}
          testID="expense-amount"
        />
        <Button label={t('expenses.add')} onPress={add} testID="expense-add" />
      </View>

      {list.length === 0 ? (
        <Text tone="muted" className="text-center">
          {t('expenses.empty')}
        </Text>
      ) : (
        <View className="overflow-hidden rounded-3xl border border-border bg-card">
          {list.map((expense, index) => (
            <View
              key={expense.id}
              className={`flex-row items-center gap-3 px-4 py-3 ${index ? 'border-t border-border' : ''}`}
            >
              <View className="flex-1">
                <Text className="font-sans-semibold" numberOfLines={1}>
                  {expense.label}
                </Text>
                <Text variant="caption" tone="muted">
                  {new Date(expense.at).toLocaleTimeString(locale, {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
              <Text className="font-sans-bold text-lantern">-{formatVnd(expense.amount)}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.delete')}
                hitSlop={8}
                onPress={() => void remove(expense.id)}
                className="size-9 items-center justify-center rounded-full bg-muted active:scale-90"
              >
                <Icon as={Trash2} size={16} color="muted-foreground" />
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </SubScreen>
  )
}
