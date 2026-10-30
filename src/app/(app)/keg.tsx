import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { Platform, Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { dialog, toast } from '@/components/feedback'
import { Button, Input, Text } from '@/components/ui'
import {
  glassesLeft,
  KEG_SIZES_L,
  KegBarrel,
  kegLeftMl,
  kegShare,
  useLabels,
  usePub,
} from '@/features/pub'
import { playEffect } from '@/lib/sound'
import { cn } from '@/lib/utils'

const litres = (ml: number) => Math.round(ml / 100) / 10

export default function KegScreen() {
  const { t, locale } = useLabels()
  const keg = usePub((state) => state.keg)
  const lowShare = usePub((state) => state.settings.kegLow)
  const [size, setSize] = useState<number>(30)
  const [measure, setMeasure] = useState('')

  const tap = async () => {
    if (keg && kegLeftMl(keg) > 0) {
      const ok = await dialog.confirm({
        title: t('keg.replaceConfirm'),
        confirmLabel: t('keg.tap'),
      })
      if (!ok) return
    }
    usePub.getState().tapKeg(size * 1000)
    if (Platform.OS !== 'web')
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    playEffect('pour')
  }

  const adjust = () => {
    const value = Number(measure.replace(',', '.'))
    if (!keg || !Number.isFinite(value) || value < 0) return
    usePub.getState().adjustKeg(Math.round(value * 1000))
    setMeasure('')
    toast.success(t('keg.left', { l: litres(Math.min(keg.sizeMl, value * 1000)) }))
  }

  const share = keg ? kegShare(keg) : 0
  const low = !!keg && share <= lowShare

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-4 px-4 pb-8 pt-2">
        <Text variant="h1">{t('keg.title')}</Text>

        {keg ? (
          <View className="items-center gap-3 rounded-3xl border border-border bg-card p-5">
            <KegBarrel share={share} low={low} sizeL={keg.sizeMl / 1000} />
            <Text
              testID="keg-left"
              className={cn(
                'font-sans-black text-4xl leading-[48px]',
                low ? 'text-lantern' : 'text-primary',
              )}
            >
              {t('keg.left', { l: litres(kegLeftMl(keg)) })}
            </Text>
            <Text className="font-sans-semibold text-base">
              {t('keg.glasses', { count: glassesLeft(keg) })}
            </Text>
            {low ? (
              <View className="rounded-full bg-lantern px-3 py-1">
                <Text className="font-sans-bold text-sm text-white">{t('keg.low')}</Text>
              </View>
            ) : null}
            <Text variant="caption" tone="muted">
              {t('keg.size', { l: keg.sizeMl / 1000 })} ·{' '}
              {t('keg.poured', { l: litres(keg.pouredMl) })} ·{' '}
              {t('keg.tappedAt', {
                time: new Date(keg.tappedAt).toLocaleString(locale, {
                  hour: '2-digit',
                  minute: '2-digit',
                  day: 'numeric',
                  month: 'numeric',
                }),
              })}
            </Text>
          </View>
        ) : (
          <View className="items-center gap-3 rounded-3xl border border-dashed border-input bg-card p-6">
            <KegBarrel share={0} low={false} />
            <Text tone="muted" className="text-center">
              {t('keg.none')}
            </Text>
          </View>
        )}

        <View className="gap-2 rounded-3xl bg-secondary p-4">
          <Text variant="h3">{t('keg.tap')}</Text>
          <View className="flex-row gap-2">
            {KEG_SIZES_L.map((value) => (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ selected: size === value }}
                onPress={() => setSize(value)}
                className={cn(
                  'flex-1 items-center rounded-2xl border-2 py-3',
                  size === value ? 'border-primary bg-card' : 'border-transparent bg-card/60',
                )}
              >
                <Text className="font-sans-black text-lg">{value}L</Text>
              </Pressable>
            ))}
          </View>
          <Button label={t('keg.tap')} onPress={() => void tap()} testID="keg-tap" />
          <Text variant="caption" className="text-secondary-foreground">
            {t('keg.hint')}
          </Text>
        </View>

        {keg ? (
          <View className="gap-2">
            <Input
              label={t('keg.adjust')}
              hint={t('keg.adjustHint')}
              value={measure}
              onChangeText={setMeasure}
              keyboardType="decimal-pad"
              placeholder="12.5"
            />
            <Button
              variant="outline"
              label={t('common.save')}
              onPress={adjust}
              disabled={!measure}
            />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}
