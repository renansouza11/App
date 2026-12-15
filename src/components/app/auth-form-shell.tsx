import * as React from 'react'

export function AuthFormShell({
  title,
  description,
  children,
  footer,
}: {
  title: string
  description?: string
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  return (
    <div>
      <h1 className="text-display-sm">{title}</h1>
      {description && <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{description}</p>}
      <div className="mt-8">{children}</div>
      {footer && <div className="mt-7 text-center text-sm text-muted-foreground">{footer}</div>}
    </div>
  )
}
