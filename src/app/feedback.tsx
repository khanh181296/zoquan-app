import * as Application from 'expo-application'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Linking, Platform, TextInput, View } from 'react-native'

import { BRAND } from '@/brand'
import { toast } from '@/components/feedback'
import { SubScreen } from '@/components/layout/sub-screen'
import { Float } from '@/components/motion'
import { Button, Chip, Text } from '@/components/ui'
import { Env } from '@/lib/env'
import { useThemeColors } from '@/lib/theme'

const KINDS = [
  { id: 'idea', emoji: '💡' },
  { id: 'bug', emoji: '🐞' },
  { id: 'content', emoji: '🍺' },
  { id: 'love', emoji: '💖' },
] as const
const MOODS = ['😍', '🙂', '😐', '😕'] as const

type Kind = (typeof KINDS)[number]['id']

export default function FeedbackScreen() {
  const { t } = useTranslation()
  const { colors } = useThemeColors()
  const [kind, setKind] = useState<Kind>('idea')
  const [mood, setMood] = useState<string>('🙂')
  const [note, setNote] = useState('')

  const send = async () => {
    if (!Env.SUPPORT_EMAIL) {
      toast.info(t('feedback.noEmail'))
      return
    }
    const version = `${Application.nativeApplicationVersion ?? '-'} (${Application.nativeBuildVersion ?? '-'})`
    const subject = `${BRAND.name} – ${t(`feedback.kinds.${kind}`)} ${mood}`
    const body = `${note.trim()}\n\n—\n${BRAND.name} ${version} · ${Platform.OS} ${Platform.Version}`
    const url = `mailto:${Env.SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    try {
      await Linking.openURL(url)
      setNote('')
    } catch {
      toast.info(t('feedback.noMailApp', { email: Env.SUPPORT_EMAIL }))
    }
  }

  return (
    <SubScreen title={t('feedback.title')}>
      <View className="items-center gap-2 rounded-3xl border-2 border-dashed border-primary bg-secondary p-6">
        <Float>
          <Text className="text-6xl">💌</Text>
        </Float>
        <Text variant="h2" className="text-center">
          {t('feedback.heading')}
        </Text>
        <Text tone="muted" className="text-center">
          {t('feedback.subtitle')}
        </Text>
      </View>

      <View className="gap-2">
        <Text variant="label">{t('feedback.kindLabel')}</Text>
        <View className="flex-row flex-wrap gap-2">
          {KINDS.map((item) => (
            <Chip
              key={item.id}
              emoji={item.emoji}
              label={t(`feedback.kinds.${item.id}`)}
              selected={kind === item.id}
              onPress={() => setKind(item.id)}
            />
          ))}
        </View>
      </View>

      <View className="gap-2">
        <Text variant="label">{t('feedback.moodLabel')}</Text>
        <View className="flex-row gap-2">
          {MOODS.map((item) => (
            <Chip key={item} label={item} selected={mood === item} onPress={() => setMood(item)} />
          ))}
        </View>
      </View>

      <View className="rounded-2xl border border-border bg-card p-4">
        <TextInput
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={2000}
          placeholder={t('feedback.placeholder')}
          placeholderTextColor={colors['muted-foreground']}
          className="min-h-36 font-sans text-base text-foreground"
          style={{ textAlignVertical: 'top' }}
          accessibilityLabel={t('feedback.placeholder')}
          testID="feedback-note"
        />
      </View>

      <Button size="lg" label={`💌 ${t('feedback.send')}`} disabled={!note.trim()} onPress={send} />
      <Text variant="caption" tone="muted" className="text-center">
        {t('feedback.privacy')}
      </Text>
    </SubScreen>
  )
}
