import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-200 [&_svg]:size-3',
  {
    variants: {
      variant: {
        default: 'bg-ink/[0.06] text-ink',
        gold: 'bg-sun/30 text-sun-700',
        sun: 'bg-sun text-ink',
        olive: 'bg-olive-100 text-olive-600',
        blush: 'bg-blush-100 text-blush-400',
        lilac: 'bg-lilac-100 text-lilac-400',
        outline: 'border border-ink/15 text-ink',
        muted: 'bg-muted text-muted-foreground',
        success: 'bg-olive-100 text-olive-600',
        light: 'bg-white/15 text-surface border border-white/20',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof badgeVariants>) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { badgeVariants }
