import { pubReminders } from '@/features/pub'

/** Everything the place should be told about from now on, in the current language */
export const appReminders = (now = new Date()) => pubReminders(now)
