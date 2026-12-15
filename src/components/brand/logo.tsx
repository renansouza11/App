import { cn } from '@/lib/utils'

/**
 * Marca SELAH.
 * O símbolo é uma pausa — "selah" aparece nos Salmos como indicação de
 * interrupção para contemplar. Duas hastes e um ponto de respiro.
 */
export function SelahMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={cn('h-7 w-7', className)} aria-hidden>
      <path d="M9 5.5v12.2a4.2 4.2 0 0 0 8.4 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M19 22.5V10.3a4.2 4.2 0 0 0-8.4 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.45" />
      <circle cx="14" cy="14" r="1.35" fill="currentColor" />
    </svg>
  )
}

export function Logo({ className, tone = 'dark' }: { className?: string; tone?: 'dark' | 'light' }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', tone === 'light' ? 'text-surface' : 'text-ink', className)}>
      <SelahMark className={tone === 'light' ? 'text-sun-300' : 'text-sun-600'} />
      <span className="font-display text-[1.35rem] font-medium tracking-[0.18em]">SELAH</span>
    </span>
  )
}
