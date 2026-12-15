'use client'

import { MotionConfig } from 'framer-motion'
import { ease, duration } from '@/lib/motion'

/**
 * Configuração global de movimento.
 *
 * `reducedMotion="user"` faz o Framer Motion ler a preferência do sistema e,
 * quando ela pede menos movimento, descartar transform e layout de todas as
 * animações do produto — mantendo apenas opacidade. Não é preciso tratar o
 * caso componente a componente.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: duration.base, ease: ease.out }}>
      {children}
    </MotionConfig>
  )
}
