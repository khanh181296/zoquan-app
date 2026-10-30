import { router } from 'expo-router'
import { Crown, Volume2 } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'

import { Card, Icon, ListItem, Switch, Text } from '@/components/ui'
import { usePremium } from '@/features/premium'
import { useSoundPrefs } from '@/lib/sound'

/** Settings every Wellbits app shares: Plus and sound */
export function GeneralSection() {
  const { t } = useTranslation()
  const plus = usePremium((state) => state.plus)
  const effects = useSoundPrefs((state) => state.effects)

  return (
    <>
      <Card>
        <ListItem
          icon={Crown}
          title={t('settings.premium')}
          value={plus ? '🍻' : '👑'}
          onPress={() => router.push('/premium')}
        />
      </Card>
      <Card>
        <View className="min-h-14 flex-row items-center gap-3 px-4 py-3">
          <Icon as={Volume2} size={20} color="muted-foreground" />
          <Text className="flex-1">{t('settings.effects')}</Text>
          <Switch
            value={effects}
            onValueChange={(value) => useSoundPrefs.getState().setEffects(value)}
            accessibilityLabel={t('settings.effects')}
          />
        </View>
      </Card>
    </>
  )
}
