import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium tracking-wide transition-colors [&_svg]:size-3',
  {
    variants: {
      variant: {
        default: 'bg-forest/[0.07] text-forest',
        gold: 'bg-gold/15 text-gold-600',
        outline: 'border border-forest/15 text-forest',
        muted: 'bg-muted text-muted-foreground',
        success: 'bg-forest-100 text-forest-600',
        light: 'bg-cream/15 text-cream border border-cream/20',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof badgeVariants>) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { badgeVariants }
