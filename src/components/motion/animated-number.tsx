'use client'

import * as React from 'react'
import { animate, useInView, useReducedMotion } from 'framer-motion'
import { duration as D, ease } from '@/lib/motion'

/**
 * Faz um número contar até o valor real quando entra em vista.
 *
 * O valor final é sempre o que veio do banco: a contagem é só a forma de
 * chegar nele. Com preferência por movimento reduzido, o número aparece
 * direto no valor final.
 */
export function AnimatedNumber({
  value,
  className,
  format,
}: {
  value: number
  className?: string
  format?: (n: number) => string
}) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const reduced = useReducedMotion()
  const [shown, setShown] = React.useState(reduced ? value : 0)

  React.useEffect(() => {
    if (reduced) {
      setShown(value)
      return
    }
    if (!inView) return
    const controls = animate(0, value, {
      duration: value > 40 ? 1.1 : 0.8,
      ease: ease.out,
      onUpdate: (v) => setShown(Math.round(v)),
    })
    return () => controls.stop()
  }, [inView, value, reduced])

  return (
    <span ref={ref} className={className}>
      {format ? format(shown) : shown}
    </span>
  )
}

/** Duração de referência para quem precisa sincronizar algo com a contagem. */
export const COUNT_DURATION = D.slower
