'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, Flame } from 'lucide-react'
import { Sunrise } from '@/components/illustrations/sunrise'
import { Button } from '@/components/ui/button'
import { CheckMark } from '@/components/motion/check-mark'
import { duration, ease } from '@/lib/motion'

type MomentCardProps = {
  /** Título do devocional de hoje; ausente quando não há conteúdo publicado. */
  title?: string
  scripture?: string | null
  minutes?: number | null
  theme?: string | null
  href?: string
  done?: boolean
}

/**
 * "Seu momento com Deus" — o cartão principal do início.
 *
 * Entra com fade e escala, traz a ilustração do amanhecer ao fundo e carrega
 * a única ação em destaque da tela.
 */
export function MomentCard({ title, scripture, minutes, theme, href, done }: MomentCardProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: duration.slower, ease: ease.out }}
      whileTap={{ scale: 0.99 }}
      className="relative flex flex-col overflow-hidden rounded-[2rem] bg-sun shadow-sun"
    >
      {/* O texto fica numa camada; a ilustração, numa faixa própria embaixo.
          Nenhuma das duas invade a outra, em nenhuma largura de tela. */}
      <div className="relative z-10 flex flex-1 flex-col p-5 pb-6 sm:p-7 sm:pb-7">
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: duration.slow, ease: ease.out }}
          className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/55"
        >
          Seu momento com Deus
        </motion.p>

        {title ? (
          <>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16, duration: duration.slower, ease: ease.out }}
              className="mt-3 max-w-[22ch] text-balance font-display text-[26px] font-bold leading-[1.15] text-ink sm:text-[30px]"
            >
              {title}
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24, duration: duration.slow, ease: ease.out }}
              className="mt-3 max-w-[34ch] text-[14px] leading-relaxed text-ink/70"
            >
              Reserve alguns minutos para refletir, agradecer e fortalecer sua fé.
            </motion.p>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3, duration: duration.slow }}
              className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] font-medium text-ink/60"
            >
              {scripture && <span>{scripture}</span>}
              {minutes ? (
                <>
                  <span aria-hidden>·</span>
                  <span>{minutes} min de leitura</span>
                </>
              ) : null}
              {theme && (
                <>
                  <span aria-hidden>·</span>
                  <span>{theme}</span>
                </>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.36, duration: duration.slow, ease: ease.out }}
              className="mt-auto flex flex-wrap items-center gap-3 pt-6"
            >
              <Button asChild variant="dark" size="lg" className="group">
                <Link href={href ?? '/app/devocionais'}>
                  {done ? 'Reler devocional' : 'Começar devocional'}
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Button>
              {done && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ink/10 px-3.5 py-2 text-[12px] font-semibold text-ink/75">
                  <CheckMark size={14} /> Concluído hoje
                </span>
              )}
            </motion.div>
          </>
        ) : (
          <>
            <h2 className="mt-3 max-w-[20ch] font-display text-[26px] font-bold leading-tight text-ink">
              Nenhum devocional publicado para o seu perfil
            </h2>
            <p className="mt-3 max-w-[36ch] text-[14px] leading-relaxed text-ink/70">
              Assim que houver conteúdo novo no catálogo, ele aparece aqui.
            </p>
            <div className="mt-auto pt-6">
              <Button asChild variant="dark" size="lg">
                <Link href="/app/devocionais">Ver a biblioteca</Link>
              </Button>
            </div>
          </>
        )}
      </div>

      <Sunrise className="h-[124px] w-full shrink-0 sm:h-[136px]" />
    </motion.section>
  )
}

/**
 * Faixa estreita ao lado do cartão principal, com a sequência de dias.
 * O número vem do banco — é a constância real de quem está lendo.
 */
export function StreakRail({ streak }: { streak: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 14 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.12, duration: duration.slower, ease: ease.out }}
      className="relative flex w-[68px] shrink-0 flex-col items-center justify-between overflow-hidden rounded-[2rem] bg-sand-300/70 py-5 sm:w-[78px] sm:py-6"
    >
      <motion.span
        className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-sun-600"
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Flame className="h-[18px] w-[18px]" aria-hidden />
      </motion.span>

      <span
        className="font-display text-[13px] font-semibold tracking-[0.1em] text-ink/55"
        style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
      >
        SEQUÊNCIA
      </span>

      <span className="font-display text-[22px] font-bold text-ink">{streak}</span>
      <span className="sr-only">
        {streak === 1 ? '1 dia seguido de leitura' : `${streak} dias seguidos de leitura`}
      </span>
    </motion.div>
  )
}
