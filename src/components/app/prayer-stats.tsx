'use client'

import { motion } from 'framer-motion'
import { AnimatedNumber } from '@/components/motion/animated-number'
import { ValueBar } from '@/components/motion/value-bar'
import { duration, ease } from '@/lib/motion'

export type SpiritualMetric = {
  key: string
  label: string
  value: number
  color: string
}

/**
 * Retrospectiva do diário espiritual.
 *
 * O número grande e cada barra vêm de contagens reais do banco: dias com
 * devocional concluído, registros de oração, registros de gratidão e jornadas
 * terminadas. A barra mais alta é a maior contagem; as outras são proporção
 * dela. Quando tudo está em zero, nenhuma barra é inventada.
 */
export function PrayerStats({
  total,
  metrics,
}: {
  total: number
  metrics: SpiritualMetric[]
}) {
  const max = Math.max(1, ...metrics.map((m) => m.value))
  const hasAny = metrics.some((m) => m.value > 0)

  return (
    <section className="rounded-[2rem] bg-card p-6 shadow-subtle sm:p-7">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: duration.slower, ease: ease.out }}
        className="text-center"
      >
        <p className="font-display text-numeral font-extrabold text-ink">
          <AnimatedNumber value={total} />
        </p>
        <p className="mx-auto mt-1 max-w-[32ch] text-[14px] leading-relaxed text-muted-foreground">
          {total === 0
            ? 'Comece guardando um pedido ou um agradecimento.'
            : total === 1
              ? 'Um registro guardado. Volte nele quando a resposta chegar.'
              : 'Registros guardados. Volte neles quando a resposta chegar.'}
        </p>
      </motion.div>

      <div className="mt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-[15px] font-bold text-ink">Sua caminhada</h2>
          <span className="text-[12px] text-muted-foreground">desde o início</span>
        </div>
        <div className="mt-1 h-px bg-border" />

        {hasAny ? (
          <div className="mt-6 flex h-[190px] items-stretch gap-3">
            {metrics.map((m, i) => (
              <ValueBar
                key={m.key}
                percent={(m.value / max) * 100}
                label={m.label}
                caption={`${m.label}: ${m.value}`}
                value={m.value}
                color={m.color}
                index={i}
              />
            ))}
          </div>
        ) : (
          <p className="mt-6 text-[14px] leading-relaxed text-muted-foreground">
            Assim que você concluir um devocional ou registrar uma oração, os números aparecem aqui.
          </p>
        )}
      </div>
    </section>
  )
}

/** Divisão dos registros por categoria, em barras horizontais curtas. */
export function CategoryBreakdown({
  items,
}: {
  items: { label: string; count: number }[]
}) {
  if (items.length === 0) return null
  const max = Math.max(...items.map((i) => i.count))

  return (
    <section className="rounded-[2rem] bg-card p-6 shadow-subtle">
      <h2 className="font-display text-[15px] font-bold text-ink">Por categoria</h2>
      <ul className="mt-5 space-y-3.5">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-3">
            <span className="w-[78px] shrink-0 truncate text-[13px] text-ink/70">{item.label}</span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-sand-200">
              <motion.span
                className="block h-full rounded-full bg-sun"
                initial={{ width: 0 }}
                whileInView={{ width: `${(item.count / max) * 100}%` }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: duration.slower, ease: ease.out, delay: i * 0.06 }}
              />
            </span>
            <span className="w-6 shrink-0 text-right text-[13px] font-semibold text-ink">{item.count}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
