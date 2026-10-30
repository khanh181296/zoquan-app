import { Text as RNText, type TextProps as RNTextProps } from 'react-native'
import { tv, type VariantProps } from 'tailwind-variants'

import { cn } from '@/lib/utils'

export const textVariants = tv({
  base: 'text-foreground',
  variants: {
    variant: {
      h1: 'font-sans-black text-3xl',
      h2: 'font-sans-black text-2xl',
      h3: 'font-sans-bold text-lg',
      body: 'font-sans text-base',
      label: 'font-sans-bold text-sm',
      caption: 'font-sans-semibold text-xs',
    },
    tone: {
      default: '',
      muted: 'text-muted-foreground',
      primary: 'text-primary',
      destructive: 'text-destructive',
      inverse: 'text-primary-foreground',
    },
  },
  defaultVariants: { variant: 'body', tone: 'default' },
})

export type TextProps = RNTextProps & VariantProps<typeof textVariants> & { className?: string }

export function Text({ variant, tone, className, ...props }: TextProps) {
  return <RNText className={cn(textVariants({ variant, tone }), className)} {...props} />
}
