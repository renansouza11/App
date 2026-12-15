'use client'

import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * O amarelo é a cor de ação do produto: `default` é o botão amarelo. `dark`
 * existe para quando o amarelo já está no fundo.
 *
 * A compressão ao toque (`active:scale-[0.96]`) é feita em CSS, e não em
 * JavaScript, porque o botão também é renderizado como link (`asChild`) e
 * precisa responder igual nos dois casos.
 */
const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold',
    'transition-[background-color,color,box-shadow,transform,border-color] duration-200 ease-selah',
    'active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50',
    '[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:transition-transform [&_svg]:duration-300',
  ].join(' '),
  {
    variants: {
      variant: {
        default: 'bg-sun text-ink shadow-sun hover:bg-sun-300 hover:shadow-lifted',
        gold: 'bg-sun text-ink shadow-sun hover:bg-sun-300 hover:shadow-lifted',
        dark: 'bg-ink text-surface shadow-soft hover:bg-ink-600 hover:shadow-lifted',
        olive: 'bg-olive text-white shadow-soft hover:bg-olive-500',
        outline: 'border border-ink/15 bg-transparent text-ink hover:border-ink/35 hover:bg-ink/[0.04]',
        ghost: 'text-ink hover:bg-ink/[0.06]',
        subtle: 'bg-surface text-ink border border-border shadow-subtle hover:border-ink/20 hover:shadow-soft',
        link: 'text-ink underline-offset-4 hover:underline rounded-none active:scale-100',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
      },
      size: {
        sm: 'h-9 px-4 text-[13px]',
        default: 'h-11 px-6',
        lg: 'h-[54px] px-8 text-[15px]',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {loading && <Loader2 className="animate-spin" aria-hidden />}
            {children}
          </>
        )}
      </Comp>
    )
  },
)
Button.displayName = 'Button'

export { Button, buttonVariants }
