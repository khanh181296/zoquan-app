import { router } from 'expo-router'
import { EyeOff, Plus } from 'lucide-react-native'
import { Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Icon, Text } from '@/components/ui'
import { CATEGORIES, formatVnd, useLabels, usePub } from '@/features/pub'

export default function MenuScreen() {
  const { t, itemLabel } = useLabels()
  const menu = usePub((state) => state.menu)

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-4 pb-2 pt-2">
        <Text variant="h1">{t('menu.title')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('menu.add')}
          testID="menu-add"
          onPress={() => router.push('/item')}
          className="h-11 flex-row items-center gap-1.5 rounded-full bg-primary px-4 active:scale-95"
        >
          <Icon as={Plus} size={18} color="primary-foreground" />
          <Text className="font-sans-bold text-primary-foreground">{t('menu.add')}</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerClassName="gap-5 px-4 pb-8">
        {CATEGORIES.map((category) => {
          const items = menu.filter((item) => item.category === category)
          return (
            <View key={category} className="gap-2">
              <View className="flex-row items-center justify-between">
                <Text className="font-sans-black text-xs uppercase tracking-widest text-muted-foreground">
                  {t(`categories.${category}`)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t('menu.addNew')} · ${t(`categories.${category}`)}`}
                  hitSlop={8}
                  onPress={() => router.push({ pathname: '/item', params: { category } })}
                  className="flex-row items-center gap-1 active:opacity-60"
                >
                  <Icon as={Plus} size={14} color="primary" />
                  <Text className="font-sans-bold text-xs text-primary">{t('menu.addNew')}</Text>
                </Pressable>
              </View>
              {!items.length && (
                <Text variant="caption" tone="muted">
                  {t('menu.emptyCategory')}
                </Text>
              )}
              {items.length > 0 && (
                <View className="overflow-hidden rounded-3xl border border-border bg-card">
                  {items.map((item, index) => (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      onPress={() => router.push({ pathname: '/item', params: { id: item.id } })}
                      className={`flex-row items-center gap-3 px-4 py-3 active:bg-muted ${index ? 'border-t border-border' : ''}`}
                    >
                      <Text className="text-2xl">{item.emoji}</Text>
                      <View className="flex-1">
                        <Text className="font-sans-semibold" numberOfLines={1}>
                          {itemLabel(item)}
                        </Text>
                        {item.kegMl ? (
                          <Text variant="caption" tone="muted">
                            🍺 {item.kegMl} ml
                          </Text>
                        ) : null}
                      </View>
                      {item.hidden ? (
                        <View className="flex-row items-center gap-1">
                          <Icon as={EyeOff} size={14} color="muted-foreground" />
                          <Text variant="caption" tone="muted">
                            {t('menu.hidden')}
                          </Text>
                        </View>
                      ) : null}
                      <Text className="font-sans-bold text-primary">{formatVnd(item.price)}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          )
        })}
      </ScrollView>
    </SafeAreaView>
  )
}
