import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'

import { useThemeColors } from '@/lib/theme'

const W = 170
const H = 220

/**
 * A steel bia hơi keg seen through a window: the beer level drops as it is poured, with a
 * gently rocking head of foam, and turns lantern red once the keg is running low.
 */
export function KegBarrel({ share, low }: { share: number; low: boolean }) {
  const { colors } = useThemeColors()
  const level = useSharedValue(share)
  const rock = useSharedValue(0)
  useEffect(() => {
    level.value = withTiming(share, { duration: 900, easing: Easing.out(Easing.cubic) })
  }, [share, level])
  useEffect(() => {
    rock.value = withRepeat(
      withSequence(withTiming(1, { duration: 1400 }), withTiming(-1, { duration: 1400 })),
      -1,
      true,
    )
  }, [rock])
  const inner = H - 56
  const liquid = useAnimatedStyle(() => ({ height: Math.max(0, level.value) * inner }))
  const foam = useAnimatedStyle(() => ({ transform: [{ translateX: rock.value * 6 }] }))

  return (
    <View style={{ width: W, height: H }}>
      <Svg width={W} height={H} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="steel" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#9AA3AB" />
            <Stop offset="0.35" stopColor="#E9EEF2" />
            <Stop offset="0.7" stopColor="#B8C1C8" />
            <Stop offset="1" stopColor="#7F8890" />
          </LinearGradient>
        </Defs>
        <Rect x={8} y={18} width={W - 16} height={H - 26} rx={22} fill="url(#steel)" />
        <Rect x={8} y={44} width={W - 16} height={6} fill="#8A939B" opacity={0.6} />
        <Rect x={8} y={H - 40} width={W - 16} height={6} fill="#8A939B" opacity={0.6} />
        <Rect x={W / 2 - 22} y={4} width={44} height={18} rx={5} fill="#6E777F" />
        <Path d={`M${W / 2 - 10} 4 h20 v-4 h-20 z`} fill={colors.lantern} />
      </Svg>
      <View
        style={{
          position: 'absolute',
          left: 30,
          right: 30,
          top: 32,
          bottom: 24,
          borderRadius: 16,
          overflow: 'hidden',
          backgroundColor: 'rgba(20,14,8,0.55)',
          justifyContent: 'flex-end',
        }}
      >
        <Animated.View style={[{ backgroundColor: low ? colors.lantern : colors.beer }, liquid]}>
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: -7,
                left: -10,
                right: -10,
                height: 14,
                borderRadius: 7,
                backgroundColor: colors.foam,
              },
              foam,
            ]}
          />
        </Animated.View>
      </View>
    </View>
  )
}
