'use client'

import { AlertCircle, CheckCircle2 } from 'lucide-react'

export function FormFeedback({ error, success }: { error?: string; success?: string }) {
  if (!error && !success) return null

  if (error) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/[0.06] px-4 py-3 text-sm text-destructive"
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>{error}</span>
      </div>
    )
  }

  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-xl border border-forest/20 bg-forest/[0.05] px-4 py-3 text-sm text-forest"
    >
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden />
      <span>{success}</span>
    </div>
  )
}
