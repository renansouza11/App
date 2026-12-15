'use client'

import * as React from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { duration, ease } from '@/lib/motion'

/**
 * Barra vertical arredondada dos gráficos de retrospectiva.
 *
 * A barra cresce de 0 até a altura real quando entra em vista. A altura vem
 * sempre de um valor do banco — nenhum indicador aqui é decorativo.
 */
export function ValueBar({
  percent,
  label,
  caption,
  value,
  color = 'bg-sun',
  index = 0,
}: {
  /** Altura da barra, de 0 a 100. */
  percent: number
  /** Texto curto sob a barra. */
  label: string
  /** Descrição acessível completa. */
  caption: string
  /** O que aparece escrito dentro da barra. */
  value: React.ReactNode
  color?: string
  index?: number
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.3 })
  const reduced = useReducedMotion()

  /* Um valor zero não vira barra: um toco colorido faria parecer que há
     alguma coisa contada ali. O número aparece no pé do trilho vazio. */
  const empty = percent <= 0
  const height = empty ? 0 : Math.max(16, Math.min(100, percent))

  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-2.5">
      {/* O trilho precisa de altura própria: a barra é medida em porcentagem
          dele, então um contêiner de altura automática não resolveria nada. */}
      <div ref={ref} className="relative w-full flex-1 overflow-hidden rounded-full bg-sand-200/80">
        {empty ? (
          /* Sem preenchimento nenhum: um toco colorido faria parecer que há
             alguma coisa contada aqui. Só o número, no pé do trilho. */
          <span
            className="absolute inset-x-0 bottom-2.5 text-center text-[11px] font-semibold text-ink/35"
            role="img"
            aria-label={caption}
          >
            {value}
          </span>
        ) : (
          <motion.div
            className={cn('absolute inset-x-0 bottom-0 flex items-end justify-center rounded-full pb-2.5', color)}
            initial={{ height: reduced ? `${height}%` : '0%' }}
            animate={inView ? { height: `${height}%` } : undefined}
            transition={{ duration: duration.slower, ease: ease.out, delay: reduced ? 0 : 0.08 * index }}
            role="img"
            aria-label={caption}
          >
            <motion.span
              className="select-none text-[11px] font-semibold text-ink/80"
              initial={{ opacity: reduced ? 1 : 0 }}
              animate={inView ? { opacity: 1 } : undefined}
              transition={{ duration: duration.base, delay: reduced ? 0 : 0.45 + 0.08 * index }}
              aria-hidden
            >
              {value}
            </motion.span>
          </motion.div>
        )}
      </div>
      <span className="w-full truncate px-0.5 text-center text-[11px] leading-tight text-muted-foreground">
        {label}
      </span>
    </div>
  )
}
