import { router, useLocalSearchParams } from 'expo-router'
import { Eye, EyeOff, Trash2 } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { dialog, toast } from '@/components/feedback'
import { SubScreen } from '@/components/layout/sub-screen'
import { Button, Input, SegmentedControl, Text } from '@/components/ui'
import { CATEGORIES, type Category, formatVnd, useLabels, usePub } from '@/features/pub'
import { playEffect } from '@/lib/sound'
import { cn } from '@/lib/utils'

const EMOJIS = [
  '🍺',
  '🍾',
  '🥫',
  '🍶',
  '🥜',
  '🧈',
  '🥟',
  '🦑',
  '🐟',
  '🦐',
  '🐚',
  '🦪',
  '🦀',
  '🐙',
  '🐸',
  '🌽',
  '🍟',
  '🥒',
  '🍗',
  '🥩',
  '🍖',
  '🐐',
  '🥚',
  '🍲',
  '🥬',
  '🍚',
  '🍢',
  '🥗',
  '🍜',
  '🧊',
  '🥤',
  '💧',
  '🍵',
  '🍽️',
]

const digits = (text: string) => Number(text.replace(/\D/g, '')) || 0

/** Add or edit a menu item: name, icon, price, type and how much it pours from the keg */
export default function ItemScreen() {
  const params = useLocalSearchParams<{ id?: string; category?: Category; table?: string }>()
  const { id } = params
  const { t, itemLabel, tableLabel } = useLabels()
  const existing = usePub((state) => state.menu.find((item) => item.id === id))
  const menu = usePub((state) => state.menu)
  const table = usePub((state) => state.tables.find((item) => item.id === params.table))
  const [name, setName] = useState(existing ? itemLabel(existing) : '')
  const [emoji, setEmoji] = useState(existing?.emoji ?? '🍽️')
  const [price, setPrice] = useState(existing ? String(existing.price) : '')
  const [category, setCategory] = useState<Category>(
    existing?.category ??
      (params.category && CATEGORIES.includes(params.category) ? params.category : 'food'),
  )
  const [kegMl, setKegMl] = useState(existing?.kegMl ? String(existing.kegMl) : '0')
  const [error, setError] = useState<string>()

  const save = () => {
    const amount = digits(price)
    if (!name.trim() || amount <= 0) {
      setError(t('menu.invalid'))
      return
    }
    const key = name.trim().toLocaleLowerCase('vi')
    if (
      menu.some(
        (item) => item.id !== existing?.id && itemLabel(item).toLocaleLowerCase('vi') === key,
      )
    ) {
      setError(t('menu.duplicate'))
      return
    }
    // A default dish keeps following the language until its name is actually changed
    const renamed = !existing?.preset || name.trim() !== itemLabel(existing)
    const savedId = usePub.getState().saveItem({
      id: existing?.id,
      preset: existing?.preset,
      name: renamed ? name.trim() : undefined,
      emoji,
      price: amount,
      category,
      kegMl: category === 'beer' && digits(kegMl) > 0 ? digits(kegMl) : undefined,
      hidden: existing?.hidden,
    })
    playEffect('add')
    // Added while serving a table: it goes straight onto that table's bill
    if (!existing && table) {
      usePub.getState().order(table.id, savedId, 1)
      toast.success(t('menu.addedToTable', { name: name.trim(), table: tableLabel(table) }))
    }
    router.back()
  }

  const remove = async () => {
    if (!existing) return
    const ok = await dialog.confirm({
      title: t('menu.deleteConfirm', { name: itemLabel(existing) }),
      confirmLabel: t('menu.delete'),
      destructive: true,
    })
    if (!ok) return
    usePub.getState().deleteItem(existing.id)
    router.back()
  }

  const toggleHidden = () => {
    if (!existing) return
    usePub.getState().saveItem({ ...existing, hidden: !existing.hidden })
    toast.success(existing.hidden ? t('menu.show') : t('menu.hide'))
  }

  return (
    <SubScreen
      title={existing ? t('menu.edit') : t('menu.add')}
      footer={
        <View className="border-t border-border px-5 pb-6 pt-3">
          <Button size="lg" label={t('common.save')} onPress={save} testID="item-save" />
        </View>
      }
    >
      <Input
        label={t('menu.name')}
        value={name}
        onChangeText={(value) => {
          setName(value)
          setError(undefined)
        }}
        maxLength={40}
        testID="item-name"
      />
      <Input
        label={t('menu.price')}
        value={price}
        onChangeText={(value) => {
          setPrice(value.replace(/\D/g, ''))
          setError(undefined)
        }}
        keyboardType="number-pad"
        hint={digits(price) ? formatVnd(digits(price)) : undefined}
        error={error}
        testID="item-price"
      />
      <View className="gap-2">
        <Text variant="label">{t('menu.category')}</Text>
        <SegmentedControl
          value={category}
          onChange={setCategory}
          options={CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) }))}
        />
      </View>
      {category === 'beer' && (
        <Input
          label={t('menu.draught')}
          hint={t('menu.draughtHint')}
          value={kegMl}
          onChangeText={(value) => setKegMl(value.replace(/\D/g, ''))}
          keyboardType="number-pad"
        />
      )}
      <View className="gap-2">
        <Text variant="label">{t('menu.emoji')}</Text>
        <View className="flex-row flex-wrap gap-2">
          {EMOJIS.map((value) => (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ selected: emoji === value }}
              onPress={() => setEmoji(value)}
              className={cn(
                'size-12 items-center justify-center rounded-2xl border-2',
                emoji === value ? 'border-primary bg-secondary' : 'border-border bg-card',
              )}
            >
              <Text className="text-2xl">{value}</Text>
            </Pressable>
          ))}
        </View>
        <Input
          label={t('menu.customEmoji')}
          value={EMOJIS.includes(emoji) ? '' : emoji}
          onChangeText={(value) => setEmoji(value.trim() || '🍽️')}
          maxLength={8}
          placeholder="🍽️"
          testID="item-emoji"
        />
      </View>
      {existing ? (
        <View className="gap-2">
          <Button
            variant="outline"
            icon={existing.hidden ? Eye : EyeOff}
            label={existing.hidden ? t('menu.show') : t('menu.hide')}
            onPress={toggleHidden}
          />
          <Button
            variant="ghost"
            icon={Trash2}
            label={t('menu.delete')}
            onPress={() => void remove()}
          />
        </View>
      ) : null}
    </SubScreen>
  )
}
