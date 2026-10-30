const tokens = [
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
]

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: Object.fromEntries(
        tokens.map((token) => [token, `rgb(var(--${token}) / <alpha-value>)`]),
      ),
      borderRadius: {
        DEFAULT: '14px',
        lg: '20px',
        xl: '26px',
        '2xl': '32px',
      },
      // Big sizes default to a 1:1 line height, which clips Vietnamese accents
      fontSize: {
        '4xl': ['36px', { lineHeight: '46px' }],
        '5xl': ['48px', { lineHeight: '62px' }],
        '6xl': ['60px', { lineHeight: '78px' }],
        '7xl': ['72px', { lineHeight: '92px' }],
      },
      fontFamily: {
        sans: ['BeVietnamPro_400Regular'],
        'sans-medium': ['BeVietnamPro_500Medium'],
        'sans-semibold': ['BeVietnamPro_600SemiBold'],
        'sans-bold': ['BeVietnamPro_700Bold'],
        'sans-black': ['BeVietnamPro_800ExtraBold'],
      },
    },
  },
  plugins: [],
}
