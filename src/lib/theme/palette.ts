export const COLOR_TOKENS = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'muted',
  'muted-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'destructive',
  'destructive-foreground',
  'success',
  'warning',
  'border',
  'input',
  'ring',
  'overlay',
  'foam',
  'stool',
  'lantern',
  'wood',
  'beer',
] as const

export type ColorToken = (typeof COLOR_TOKENS)[number]
export type ColorSchemeName = 'light' | 'dark'

/** RGB channels, mirrored as CSS variables in src/global.css */
export const palette: Record<ColorSchemeName, Record<ColorToken, string>> = {
  light: {
    background: '255 248 232',
    foreground: '46 30 16',
    card: '255 253 246',
    'card-foreground': '46 30 16',
    muted: '248 236 210',
    'muted-foreground': '128 100 70',
    primary: '227 155 23',
    'primary-foreground': '46 30 16',
    secondary: '255 236 196',
    'secondary-foreground': '120 72 10',
    destructive: '210 52 46',
    'destructive-foreground': '255 255 255',
    success: '46 150 90',
    warning: '236 140 30',
    border: '238 220 186',
    input: '222 200 160',
    ring: '227 155 23',
    overlay: '46 30 16',
    foam: '255 252 240',
    stool: '30 136 210',
    lantern: '214 48 40',
    wood: '120 76 40',
    beer: '245 180 40',
  },
  dark: {
    background: '24 16 10',
    foreground: '250 238 214',
    card: '38 26 16',
    'card-foreground': '250 238 214',
    muted: '52 36 22',
    'muted-foreground': '190 160 120',
    primary: '245 180 40',
    'primary-foreground': '30 18 6',
    secondary: '70 46 18',
    'secondary-foreground': '255 226 170',
    destructive: '255 110 100',
    'destructive-foreground': '40 8 6',
    success: '110 210 140',
    warning: '250 180 80',
    border: '66 46 28',
    input: '82 58 36',
    ring: '245 180 40',
    overlay: '0 0 0',
    foam: '250 240 220',
    stool: '70 160 240',
    lantern: '240 90 80',
    wood: '90 58 32',
    beer: '245 180 40',
  },
}

export function toRgb(channels: string, alpha = 1) {
  const [r, g, b] = channels.split(' ')
  return alpha === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function getColors(scheme: ColorSchemeName) {
  return Object.fromEntries(
    COLOR_TOKENS.map((token) => [token, toRgb(palette[scheme][token])]),
  ) as Record<ColorToken, string>
}
