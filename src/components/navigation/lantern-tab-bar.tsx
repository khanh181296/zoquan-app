import * as Haptics from 'expo-haptics'
import type { LucideIcon } from 'lucide-react-native'
import { BarChart3, Beer, LayoutGrid, NotebookText, Settings } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Platform, Pressable, View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Ellipse, Path, Rect } from 'react-native-svg'

import { Icon, Text } from '@/components/ui'
import { playEffect } from '@/lib/sound'
import { useThemeColors } from '@/lib/theme'

import type { TabBarProps } from './fun-tab-bar'

const ICONS: Record<string, LucideIcon> = {
  index: LayoutGrid,
  menu: NotebookText,
  keg: Beer,
  report: BarChart3,
  settings: Settings,
}

/** A red paper lantern; lit, it glows amber and sways on its string */
function Lantern({ lit }: { lit: boolean }) {
  const { colors } = useThemeColors()
  const sway = useSharedValue(0)
  useEffect(() => {
    sway.value = lit
      ? withRepeat(
          withSequence(
            withTiming(6, { duration: 900, easing: Easing.inOut(Easing.sin) }),
            withTiming(-6, { duration: 900, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
          true,
        )
      : withTiming(0, { duration: 300 })
  }, [lit, sway])
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${sway.value}deg` }] }))
  return (
    <Animated.View style={[{ width: 22, height: 30, transformOrigin: 'top' }, style]}>
      <Svg width={22} height={30} viewBox="0 0 22 30">
        <Path d="M11 0 V5" stroke={colors.foam} strokeWidth={1} opacity={0.6} />
        <Rect x={6} y={4} width={10} height={3} rx={1} fill={colors.beer} />
        <Ellipse cx={11} cy={15} rx={10} ry={8.5} fill={colors.lantern} opacity={lit ? 1 : 0.55} />
        {lit && <Ellipse cx={11} cy={15} rx={5} ry={5.5} fill={colors.beer} opacity={0.75} />}
        <Path
          d="M4 11 Q11 9 18 11 M3 15 H19 M4 19 Q11 21 18 19"
          stroke="#000"
          strokeWidth={0.7}
          opacity={0.25}
          fill="none"
        />
        <Rect x={6} y={22.5} width={10} height={3} rx={1} fill={colors.beer} />
        <Path d="M9 26 V30 M11 26 V30 M13 26 V30" stroke={colors.beer} strokeWidth={1} />
      </Svg>
    </Animated.View>
  )
}

/** The tab bar as a string of red lanterns over a dark wooden counter */
export function LanternTabBar({ state, descriptors, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets()
  const { colors } = useThemeColors()
  const [width, setWidth] = useState(0)
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ backgroundColor: colors.wood, paddingBottom: Math.max(insets.bottom, 8) }}
    >
      {width > 0 && (
        <Svg width={width} height={10} style={{ position: 'absolute', top: 0 }}>
          <Path
            d={`M0 2 Q${width / 4} 9 ${width / 2} 2 T${width} 2`}
            stroke={colors.foam}
            strokeWidth={1}
            opacity={0.5}
            fill="none"
          />
        </Svg>
      )}
      <View className="flex-row" style={{ paddingTop: 2 }}>
        {state.routes.map((route, index) => {
          const focused = state.index === index
          const { options } = descriptors[route.key]!
          const label = typeof options.title === 'string' ? options.title : route.name
          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            })
            if (Platform.OS !== 'web') void Haptics.selectionAsync()
            if (!focused) playEffect('tap')
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name)
          }
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              testID={options.tabBarButtonTestID ?? `tab-${route.name}`}
              onPress={onPress}
              className="flex-1 items-center"
            >
              <Lantern lit={focused} />
              <View style={{ marginTop: 2 }}>
                <Icon
                  as={ICONS[route.name] ?? LayoutGrid}
                  size={20}
                  color={focused ? 'beer' : 'foam'}
                  strokeWidth={focused ? 2.5 : 1.8}
                />
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                className={`text-[11px] ${focused ? 'font-sans-bold text-beer' : 'font-sans-medium text-foam/70'}`}
              >
                {label}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
