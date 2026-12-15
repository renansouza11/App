'use client'

import * as React from 'react'
import { motion, type HTMLMotionProps } from 'framer-motion'
import { fadeUp, fadeIn, popIn, slideRight, staggerContainer, stagger } from '@/lib/motion'

const VARIANTS = { fadeUp, fadeIn, popIn, slideRight } as const
type RevealVariant = keyof typeof VARIANTS

type Common = Omit<HTMLMotionProps<'div'>, 'variants' | 'initial' | 'animate' | 'children'> & {
  children?: React.ReactNode
}

type RevealProps = Common & {
  /** Qual movimento de entrada usar. Padrão: sobe 16px e revela. */
  variant?: RevealVariant
  /** Atraso em segundos, para encadear com outros elementos. */
  delay?: number
  /** Anima quando entra na viewport, em vez de na montagem. */
  whenVisible?: boolean
}

/**
 * Revela um elemento. É a animação de entrada padrão do produto: opacidade de
 * 0 a 1 com deslocamento vertical de 16px, em ~500ms com curva ease-out.
 */
export function Reveal({ variant = 'fadeUp', delay = 0, whenVisible = false, children, ...props }: RevealProps) {
  const animation = whenVisible
    ? ({ whileInView: 'visible', viewport: { once: true, amount: 0.2 } } as const)
    : ({ animate: 'visible' } as const)

  return (
    <motion.div
      variants={VARIANTS[variant]}
      initial="hidden"
      transition={delay ? { delay } : undefined}
      {...animation}
      {...props}
    >
      {children}
    </motion.div>
  )
}

type RevealGroupProps = Common & {
  /** Intervalo entre os filhos, em segundos. */
  step?: number
  delay?: number
  whenVisible?: boolean
}

/**
 * Agrupa elementos que entram em sequência. Os filhos marcados com
 * <RevealItem> herdam o estado do grupo e aparecem um a um, nunca todos de
 * uma vez.
 */
export function RevealGroup({
  step = stagger.base,
  delay = 0,
  whenVisible = false,
  children,
  ...props
}: RevealGroupProps) {
  const animation = whenVisible
    ? ({ whileInView: 'visible', viewport: { once: true, amount: 0.15 } } as const)
    : ({ animate: 'visible' } as const)

  return (
    <motion.div variants={staggerContainer(step, delay)} initial="hidden" {...animation} {...props}>
      {children}
    </motion.div>
  )
}

type RevealItemProps = Omit<HTMLMotionProps<'div'>, 'variants' | 'children'> & {
  children?: React.ReactNode
  variant?: RevealVariant
}

/** Um item dentro de <RevealGroup>. */
export function RevealItem({ variant = 'fadeUp', children, ...props }: RevealItemProps) {
  return (
    <motion.div variants={VARIANTS[variant]} {...props}>
      {children}
    </motion.div>
  )
}
