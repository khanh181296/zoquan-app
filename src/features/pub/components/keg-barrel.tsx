import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg'

import { useThemeColors } from '@/lib/theme'

const W = 210
const H = 260
// The sight glass, where the beer shows
const GLASS = { left: 74, top: 74, width: 62, height: 142 }

/** A bubble of gas rising through the beer, starting again at the bottom */
function Bubble({
  x,
  size,
  delay,
  level,
}: {
  x: number
  size: number
  delay: number
  level: number
}) {
  const rise = useSharedValue(0)
  useEffect(() => {
    rise.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 2200 + size * 200, easing: Easing.in(Easing.quad) }),
        -1,
      ),
    )
  }, [rise, delay, size])
  const height = GLASS.height * level
  const style = useAnimatedStyle(() => ({
    opacity: height > 12 ? 0.8 * (1 - rise.value * 0.6) : 0,
    transform: [{ translateY: -rise.value * Math.max(0, height - 10) }],
  }))
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          bottom: 3,
          left: x,
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.85)',
          backgroundColor: 'rgba(255,255,255,0.25)',
        },
        style,
      ]}
    />
  )
}

/**
 * A stainless bia hơi keg with a coupler and hose on top and a sight glass on its side: the
 * beer level drops as it is poured, gas bubbles rise, the head of foam rolls, and the whole keg
 * glows lantern red once it runs low.
 */
export function KegBarrel({
  share,
  low,
  sizeL = 30,
}: {
  share: number
  low: boolean
  sizeL?: number
}) {
  const { colors } = useThemeColors()
  const level = useSharedValue(share)
  const roll = useSharedValue(0)
  const glow = useSharedValue(0)
  useEffect(() => {
    level.value = withTiming(share, { duration: 1100, easing: Easing.out(Easing.cubic) })
  }, [share, level])
  useEffect(() => {
    roll.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
        withTiming(-1, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    )
  }, [roll])
  useEffect(() => {
    glow.value = low
      ? withRepeat(
          withSequence(withTiming(1, { duration: 700 }), withTiming(0.3, { duration: 700 })),
          -1,
          true,
        )
      : withTiming(0, { duration: 300 })
  }, [low, glow])

  const beer = useAnimatedStyle(() => ({
    height: Math.max(0, Math.min(1, level.value)) * GLASS.height,
  }))
  const foam = useAnimatedStyle(() => ({ transform: [{ translateX: roll.value * 8 }] }))
  const halo = useAnimatedStyle(() => ({ opacity: glow.value * 0.55 }))
  const beerColor = low ? colors.lantern : colors.beer

  // A tick every litre, a longer one every five
  const ticks = Array.from({ length: sizeL + 1 }, (_, i) => i).filter(
    (i) => i % (sizeL > 30 ? 5 : 1) === 0,
  )

  return (
    <View style={{ width: W, height: H }}>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: 6,
            right: 6,
            top: 30,
            bottom: 2,
            borderRadius: 50,
            backgroundColor: colors.lantern,
          },
          halo,
        ]}
      />
      <Svg width={W} height={H} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="steel" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#7C858D" />
            <Stop offset="0.18" stopColor="#C9D1D8" />
            <Stop offset="0.38" stopColor="#F4F7F9" />
            <Stop offset="0.55" stopColor="#CDD4DA" />
            <Stop offset="0.82" stopColor="#9BA4AC" />
            <Stop offset="1" stopColor="#6B747C" />
          </LinearGradient>
          <LinearGradient id="rib" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#6E777F" />
            <Stop offset="0.4" stopColor="#DCE2E7" />
            <Stop offset="1" stopColor="#5F686F" />
          </LinearGradient>
          <LinearGradient id="top" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#E7ECEF" />
            <Stop offset="1" stopColor="#8E979E" />
          </LinearGradient>
        </Defs>

        {/* Hose from the coupler down to the tap */}
        <Path
          d={`M${W / 2 + 14} 22 C${W - 10} 18 ${W - 4} 70 ${W - 14} 96`}
          stroke="#3B3F44"
          strokeWidth={7}
          fill="none"
          strokeLinecap="round"
        />
        <Path
          d={`M${W / 2 + 14} 22 C${W - 10} 18 ${W - 4} 70 ${W - 14} 96`}
          stroke="#6B7177"
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
        />

        {/* Body: chime ring at the top, two rolling ribs, chime ring at the bottom */}
        <Rect x={22} y={38} width={W - 44} height={H - 50} rx={30} fill="url(#steel)" />
        <Ellipse cx={W / 2} cy={40} rx={(W - 44) / 2} ry={12} fill="url(#top)" />
        <Rect x={28} y={26} width={W - 56} height={16} rx={8} fill="url(#rib)" />
        <Rect x={16} y={96} width={W - 32} height={12} rx={6} fill="url(#rib)" />
        <Rect x={16} y={H - 66} width={W - 32} height={12} rx={6} fill="url(#rib)" />
        <Rect x={28} y={H - 22} width={W - 56} height={14} rx={7} fill="url(#rib)" />

        {/* Handle cut-outs in the top chime */}
        <Rect x={44} y={29} width={22} height={8} rx={4} fill="#4E565D" />
        <Rect x={W - 66} y={29} width={22} height={8} rx={4} fill="#4E565D" />

        {/* Coupler with its red lever */}
        <Rect x={W / 2 - 18} y={10} width={36} height={22} rx={6} fill="#5C646B" />
        <Rect x={W / 2 - 12} y={4} width={24} height={10} rx={4} fill="#7B848B" />
        <Rect x={W / 2 - 34} y={14} width={22} height={7} rx={3.5} fill={colors.lantern} />

        {/* Sight glass frame and litre marks */}
        <Rect
          x={GLASS.left - 6}
          y={GLASS.top - 6}
          width={GLASS.width + 12}
          height={GLASS.height + 12}
          rx={14}
          fill="#596168"
        />
        {ticks.map((litre) => {
          const y = GLASS.top + GLASS.height - (litre / sizeL) * GLASS.height
          const major = litre % 5 === 0
          return (
            <Path
              key={litre}
              d={`M${GLASS.left + GLASS.width + 8} ${y} h${major ? 12 : 6}`}
              stroke="#3E454B"
              strokeWidth={major ? 2 : 1}
            />
          )
        })}

        {/* Cold droplets on the steel */}
        {[
          [40, 132, 3],
          [48, 170, 2.2],
          [158, 150, 2.8],
          [166, 188, 2],
          [38, 196, 2.4],
        ].map(([x, y, r]) => (
          <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#FFFFFF" opacity={0.7} />
        ))}
        {/* A long highlight down the left of the body */}
        <Rect x={44} y={112} width={8} height={H - 186} rx={4} fill="#FFFFFF" opacity={0.35} />
      </Svg>

      {/* The sight glass itself, with the beer inside */}
      <View
        style={{
          position: 'absolute',
          left: GLASS.left,
          top: GLASS.top,
          width: GLASS.width,
          height: GLASS.height,
          borderRadius: 10,
          overflow: 'hidden',
          backgroundColor: 'rgba(24,18,12,0.72)',
          justifyContent: 'flex-end',
        }}
      >
        <Animated.View style={[{ backgroundColor: beerColor }, beer]}>
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: -8,
                left: -14,
                right: -14,
                height: 16,
                borderRadius: 8,
                backgroundColor: colors.foam,
              },
              foam,
            ]}
          />
          <Bubble x={10} size={5} delay={0} level={share} />
          <Bubble x={26} size={4} delay={700} level={share} />
          <Bubble x={40} size={6} delay={1300} level={share} />
          <Bubble x={18} size={3} delay={1900} level={share} />
        </Animated.View>
        {/* Glass shine */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 6,
            top: 6,
            bottom: 6,
            width: 6,
            borderRadius: 3,
            backgroundColor: 'rgba(255,255,255,0.28)',
          }}
        />
      </View>
    </View>
  )
}
