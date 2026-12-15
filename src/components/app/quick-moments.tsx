'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { SpotCandle, SpotFamily, SpotGarden, SpotGratitude } from '@/components/illustrations/spot'
import { duration, ease, pressScale, stagger } from '@/lib/motion'

/**
 * "Pequenos momentos" — atalhos para começos rápidos.
 *
 * Cada cartão abre uma tela real já preparada para a ação que anuncia: o
 * diário de oração abre com o formulário certo, a família abre as atividades.
 * Nenhum deles é enfeite.
 */
const MOMENTS = [
  {
    href: '/app/oracao?novo=pedido&categoria=vida_espiritual',
    title: 'Pausa e reflexão',
    prompt: 'O que pesa no seu coração agora?',
    tag: 'Pessoal',
    surface: 'bg-blush-100',
    tagClass: 'bg-white/80 text-blush-400',
    Art: SpotGarden,
  },
  {
    href: '/app/oracao?novo=gratidao',
    title: 'Gratidão',
    prompt: 'Pelo que você é grato hoje?',
    tag: 'Hoje',
    surface: 'bg-sun-100',
    tagClass: 'bg-white/80 text-sun-700',
    Art: SpotGratitude,
  },
  {
    href: '/app/oracao?novo=pedido&categoria=outros',
    title: 'Intenções do dia',
    prompt: 'Como você quer viver este dia?',
    tag: 'Pessoal',
    surface: 'bg-lilac-100',
    tagClass: 'bg-white/80 text-lilac-400',
    Art: SpotCandle,
  },
  {
    href: '/app/familia',
    title: 'Momento em família',
    prompt: 'Dez minutos juntos, sem telas.',
    tag: 'Família',
    surface: 'bg-olive-100',
    tagClass: 'bg-white/80 text-olive-600',
    Art: SpotFamily,
  },
]

export function QuickMoments() {
  return (
    <div className="snap-row -mx-5 px-5 pb-1 lg:mx-0 lg:px-0">
      {MOMENTS.map((m, i) => (
        <motion.div
          key={m.href}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 + i * stagger.base, duration: duration.slow, ease: ease.out }}
          whileHover={{ y: -4 }}
          whileTap={{ scale: pressScale }}
          className="w-[196px] shrink-0"
        >
          <Link
            href={m.href}
            className={`flex h-full flex-col justify-between rounded-3xl ${m.surface} p-4 shadow-subtle transition-shadow duration-300 hover:shadow-soft`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-display text-[15px] font-bold leading-snug text-ink">{m.title}</p>
              <m.Art size={34} className="-mt-1 shrink-0" />
            </div>
            <p className="mt-2 text-[13px] leading-snug text-ink/65">{m.prompt}</p>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-[11px] font-medium text-ink/50">Agora</span>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${m.tagClass}`}>{m.tag}</span>
            </div>
          </Link>
        </motion.div>
      ))}
    </div>
  )
}
