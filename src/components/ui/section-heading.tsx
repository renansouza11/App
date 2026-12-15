import * as React from 'react'
import { cn } from '@/lib/utils'

interface SectionHeadingProps {
  eyebrow?: string
  title: React.ReactNode
  description?: React.ReactNode
  align?: 'left' | 'center'
  tone?: 'dark' | 'light'
  className?: string
}

export function SectionHeading({ eyebrow, title, description, align = 'left', tone = 'dark', className }: SectionHeadingProps) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow && (
        <div className={cn('mb-4 flex items-center gap-3', align === 'center' && 'justify-center')}>
          <span className="rule-gold" aria-hidden />
          <span className={cn('text-xs font-medium uppercase tracking-[0.18em]', tone === 'light' ? 'text-sun-200' : 'text-sun-600')}>
            {eyebrow}
          </span>
        </div>
      )}
      <h2 className={cn('text-display-md text-balance', tone === 'light' && 'text-surface')}>{title}</h2>
      {description && (
        <p className={cn('mt-4 text-base leading-relaxed', tone === 'light' ? 'text-surface/70' : 'text-muted-foreground')}>{description}</p>
      )}
    </div>
  )
}
