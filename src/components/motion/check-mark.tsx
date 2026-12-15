'use client'

import { motion, type Variants } from 'framer-motion'
import { cn } from '@/lib/utils'
import { ease } from '@/lib/motion'

/* O traço tem ~21 unidades; 24 cobre o comprimento inteiro com folga. */
const DASH = 24

const draw: Variants = {
  hidden: { strokeDashoffset: DASH, opacity: 0 },
  visible: { strokeDashoffset: 0, opacity: 1, transition: { duration: 0.45, ease: ease.out } },
}

/**
 * Check desenhado traço a traço. Usado ao concluir uma etapa, marcar um
 * devocional como lido ou registrar uma oração respondida.
 */
export function CheckMark({ className, size = 16 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={cn('shrink-0', className)}
      aria-hidden
    >
      <motion.path
        d="M5 12.5L10 17.5L19 7"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={DASH}
        variants={draw}
        initial="hidden"
        animate="visible"
      />
    </svg>
  )
}
