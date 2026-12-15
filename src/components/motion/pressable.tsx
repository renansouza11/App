'use client'

import * as React from 'react'
import { motion, type HTMLMotionProps } from 'framer-motion'
import { duration, ease, pressScale } from '@/lib/motion'

type PressableProps = Omit<HTMLMotionProps<'div'>, 'children'> & {
  children?: React.ReactNode
  /** Elevação no ponteiro. Desligue em cartões que já flutuam. */
  lift?: boolean
  disabled?: boolean
}

/**
 * Dá a um cartão a microinteração de toque do produto: compressão ao tocar,
 * elevação discreta no ponteiro, retorno suave.
 *
 * O toque usa `whileTap`, que responde a dedo, ponteiro e teclado — nenhum
 * feedback do produto depende exclusivamente de hover.
 */
export function Pressable({ lift = true, disabled = false, children, ...props }: PressableProps) {
  if (disabled) {
    return <div {...(props as React.HTMLAttributes<HTMLDivElement>)}>{children}</div>
  }
  return (
    <motion.div
      whileHover={lift ? { y: -3 } : undefined}
      whileTap={{ scale: pressScale }}
      transition={{ duration: duration.fast, ease: ease.out }}
      {...props}
    >
      {children}
    </motion.div>
  )
}
