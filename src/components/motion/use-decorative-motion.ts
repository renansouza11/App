'use client'

import { useReducedMotion } from 'framer-motion'

/**
 * Diz se animações decorativas e contínuas (sol pulsando, nuvens andando,
 * folhas balançando) podem rodar.
 *
 * Movimento funcional — revelar conteúdo, confirmar um toque — continua
 * acontecendo sob `MotionConfig reducedMotion="user"`, que mantém a opacidade
 * e descarta o deslocamento. Movimento decorativo não tem função nenhuma:
 * quando a pessoa pede menos movimento, ele simplesmente não existe.
 */
export function useDecorativeMotion(): boolean {
  return !useReducedMotion()
}
