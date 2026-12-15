import type { Transition, Variants } from 'framer-motion'

/**
 * SELAH — Motion tokens
 *
 * Toda animação do produto sai daqui. Duração, curva e intensidade são
 * decididas uma vez e reutilizadas, para que o movimento seja reconhecível
 * entre telas em vez de improvisado em cada componente.
 *
 * Os mesmos valores existem como variáveis CSS em globals.css (--dur-*,
 * --ease-*), para animações feitas em CSS puro.
 *
 * Preferência por movimento reduzido: o produto inteiro roda sob
 * <MotionConfig reducedMotion="user">, declarado em src/app/layout.tsx.
 * O Framer Motion então descarta transform e layout, mantendo só opacidade.
 * Animações decorativas e contínuas usam `useDecorativeMotion()` e somem
 * por completo.
 */

/** Durações, em segundos (a unidade do Framer Motion). */
export const duration = {
  fast: 0.16,
  base: 0.32,
  slow: 0.5,
  slower: 0.65,
} as const

/** Curvas. `out` é a curva da casa: entra rápido e assenta devagar. */
export const ease = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
  in: [0.55, 0, 1, 0.45],
} as const

/** Molas para interação direta (toque, arrasto, indicadores que seguem o dedo). */
export const spring = {
  soft: { type: 'spring', stiffness: 260, damping: 30, mass: 0.9 },
  snappy: { type: 'spring', stiffness: 420, damping: 32, mass: 0.7 },
  gentle: { type: 'spring', stiffness: 160, damping: 26, mass: 1 },
} as const satisfies Record<string, Transition>

/** Intervalo entre filhos de um grupo escalonado. */
export const stagger = { tight: 0.045, base: 0.07, loose: 0.11 } as const

/** Escala do efeito de compressão ao toque. */
export const pressScale = 0.96

export const transition = {
  base: { duration: duration.base, ease: ease.out },
  slow: { duration: duration.slow, ease: ease.out },
  slower: { duration: duration.slower, ease: ease.out },
  fast: { duration: duration.fast, ease: ease.out },
} as const satisfies Record<string, Transition>

// ── Variantes reutilizáveis ───────────────────────────────────────────────

/** Entrada padrão: sobe 16px e revela. É a animação de entrada do produto. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: transition.slow },
}

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: transition.slow },
}

/** Botões e elementos de destaque entram com leve escala. */
export const popIn: Variants = {
  hidden: { opacity: 0, scale: 0.94 },
  visible: { opacity: 1, scale: 1, transition: { duration: duration.slow, ease: ease.out } },
}

export const slideRight: Variants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0, transition: transition.slow },
}

/** Contêiner de um grupo escalonado. */
export function staggerContainer(step: number = stagger.base, delayChildren = 0): Variants {
  return {
    hidden: {},
    visible: { transition: { staggerChildren: step, delayChildren } },
  }
}

/** Modais: fade + escala de 0.95, com saída mais curta que a entrada. */
export const modalContent: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: 8 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { duration: duration.base, ease: ease.out } },
  exit: { opacity: 0, scale: 0.97, y: 4, transition: { duration: duration.fast, ease: ease.in } },
}

export const backdrop: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: duration.base } },
  exit: { opacity: 0, transition: { duration: duration.fast } },
}

/** Menus e dropdowns: pequeno deslocamento vertical a partir da origem. */
export const menuPanel: Variants = {
  hidden: { opacity: 0, y: -6, scale: 0.97 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: duration.fast, ease: ease.out } },
  exit: { opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12, ease: ease.in } },
}

/** Troca de tela: fade curto, sem atrasar a navegação. */
export const pageTransition: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: duration.base, ease: ease.out } },
  exit: { opacity: 0, transition: { duration: 0.12 } },
}

/** Microinteração de toque usada em cartões e botões. */
export const pressable = {
  whileHover: { y: -3, transition: { duration: duration.fast, ease: ease.out } },
  whileTap: { scale: pressScale, y: 0, transition: { duration: 0.1 } },
} as const
