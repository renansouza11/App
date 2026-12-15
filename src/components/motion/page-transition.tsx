'use client'

import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { duration, ease } from '@/lib/motion'

/**
 * Transição entre telas.
 *
 * O conteúdo novo entra com fade e um deslocamento curto de 8px. Não há
 * animação de saída, de propósito: esperar a tela antiga sumir atrasaria a
 * navegação, e o pedido era o contrário — que ela pareça imediata.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: duration.base, ease: ease.out }}
    >
      {children}
    </motion.div>
  )
}
