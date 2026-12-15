'use client'

import * as React from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ease } from '@/lib/motion'

/** Tons suaves da paleta — nada de confete saturado. */
const CONFETTI_COLORS = ['#FFC443', '#91A64A', '#F4D4CE', '#DED7F8', '#FFE399']

type Piece = { id: number; x: number; delay: number; rotate: number; color: string; size: number }

function makePieces(count: number): Piece[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: (i / count) * 100 + (i % 3) * 4 - 6,
    delay: (i % 6) * 0.07,
    rotate: (i % 2 ? 1 : -1) * (40 + (i % 5) * 30),
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    size: i % 3 === 0 ? 10 : 7,
  }))
}

const PIECES = makePieces(18)

/**
 * Celebração discreta ao concluir uma jornada.
 *
 * Partículas em tons da paleta caem uma única vez e desaparecem. Com
 * preferência por movimento reduzido nada é desenhado — a mensagem de
 * conclusão, que é o conteúdo de verdade, continua aparecendo normalmente.
 */
export function Celebrate({ active, duration: lifespan = 2600 }: { active: boolean; duration?: number }) {
  const reduced = useReducedMotion()
  const [visible, setVisible] = React.useState(false)

  React.useEffect(() => {
    if (!active || reduced) return
    setVisible(true)
    const t = setTimeout(() => setVisible(false), lifespan)
    return () => clearTimeout(t)
  }, [active, reduced, lifespan])

  if (reduced) return null

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[inherit]"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.5 } }}
          aria-hidden
        >
          {PIECES.map((p) => (
            <motion.span
              key={p.id}
              className="absolute top-0 block rounded-[2px]"
              style={{ left: `${p.x}%`, width: p.size, height: p.size * 0.6, backgroundColor: p.color }}
              initial={{ y: -20, opacity: 0, rotate: 0 }}
              animate={{ y: 260, opacity: [0, 1, 1, 0], rotate: p.rotate }}
              transition={{ duration: 2.1, delay: p.delay, ease: ease.out }}
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
