import en from '@/translations/en.json'
import vi from '@/translations/vi.json'

export const resources = {
  vi: { translation: vi },
  en: { translation: en },
} as const

export type Language = keyof typeof resources

export const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'vi', label: 'Tiếng Việt' },
  { code: 'en', label: 'English' },
]

export const FALLBACK_LANGUAGE: Language = 'vi'

export const isSupportedLanguage = (code: unknown): code is Language =>
  typeof code === 'string' && code in resources
