import * as React from 'react'
import { cn } from '@/lib/utils'

export function StatCard({
  icon,
  value,
  label,
  className,
}: {
  icon?: React.ReactNode
  value: React.ReactNode
  label: string
  className?: string
}) {
  return (
    <div className={cn('rounded-3xl bg-card shadow-subtle p-5', className)}>
      {icon && <div className="mb-3 text-sun-600" aria-hidden>{icon}</div>}
      <p className="font-display text-2xl leading-none text-ink">{value}</p>
      <p className="mt-2 text-[13px] leading-snug text-muted-foreground">{label}</p>
    </div>
  )
}
