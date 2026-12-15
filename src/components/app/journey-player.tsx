'use client'

import { useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronLeft, ChevronRight, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { CheckMark } from '@/components/motion/check-mark'
import { Celebrate } from '@/components/motion/celebrate'
import { completeStepAction, startJourneyAction } from '@/lib/actions/journeys'
import { duration, ease, spring } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { JourneyProgress, JourneyStep, SpiritualJourney } from '@/types/database'

interface Props {
  journey: SpiritualJourney
  steps: JourneyStep[]
  progress: JourneyProgress | null
  canStart: boolean
}

export function JourneyPlayer({ journey, steps, progress, canStart }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [activeDay, setActiveDay] = useState(progress?.current_day ?? 1)
  const [note, setNote] = useState('')
  /* Guarda a direção do movimento para a etapa entrar pelo lado certo. */
  const direction = useRef(1)
  const [finished, setFinished] = useState(false)

  function goToDay(day: number) {
    direction.current = day >= activeDay ? 1 : -1
    setActiveDay(day)
  }

  const completedDays = new Set(progress?.completed_days ?? [])
  const step = steps.find((s) => s.day_number === activeDay)
  const pct = progress ? (completedDays.size / journey.duration_days) * 100 : 0

  function handleStart() {
    startTransition(async () => {
      const result = await startJourneyAction({ journeyId: journey.id })
      if (result.error) toast.error(result.error)
      else { toast.success(result.success!); router.refresh() }
    })
  }

  function handleComplete() {
    startTransition(async () => {
      const result = await completeStepAction({ journeyId: journey.id, day: activeDay, note: note.trim() || undefined })
      if (result.error) { toast.error(result.error); return }
      toast.success(result.success!, {
        description: result.completed ? 'Você chegou ao fim desta jornada.' : undefined,
      })
      setNote('')
      if (result.completed) {
        setFinished(true)
      } else if (activeDay < journey.duration_days) {
        goToDay(activeDay + 1)
      }
      router.refresh()
    })
  }

  // Ainda não iniciada
  if (!progress) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: duration.slow, ease: ease.out }}
        className="rounded-3xl bg-card p-8 text-center shadow-subtle"
      >
        <h2 className="font-display text-xl font-bold text-ink">Pronto para começar?</h2>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground">
          {journey.objective || `Uma jornada de ${journey.duration_days} dias com etapas curtas.`}
        </p>
        {canStart ? (
          <Button onClick={handleStart} loading={pending} size="lg" className="mt-7">
            Iniciar jornada
          </Button>
        ) : (
          <div className="mt-7">
            <p className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground">
              <Lock className="h-4 w-4" /> Esta jornada faz parte dos planos pagos.
            </p>
            <div>
              <Button asChild size="lg"><Link href="/app/assinatura">Ver planos</Link></Button>
            </div>
          </div>
        )}
      </motion.div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Conclusão da jornada */}
      <AnimatePresence>
        {finished && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: duration.slow, ease: ease.out }}
            className="rounded-3xl bg-sun p-6 text-center"
            role="status"
          >
            <p className="font-display text-[20px] font-bold text-ink">Jornada concluída</p>
            <p className="mx-auto mt-2 max-w-[44ch] text-[14px] leading-relaxed text-ink/70">
              Você percorreu os {journey.duration_days} dias. Suas anotações continuam guardadas aqui.
            </p>
            <Button asChild variant="dark" size="sm" className="mt-5">
              <Link href="/app/jornadas">Escolher a próxima</Link>
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progresso */}
      <div className="relative overflow-hidden rounded-3xl bg-card p-6 shadow-subtle">
        <Celebrate active={finished} />
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="text-ink">{completedDays.size} de {journey.duration_days} etapas</span>
          <span className="text-muted-foreground">{Math.round(pct)}%</span>
        </div>
        <Progress value={pct} />

        {/* Seletor de dias */}
        <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
          {steps.map((s) => {
            const done = completedDays.has(s.day_number)
            const active = s.day_number === activeDay
            return (
              <motion.button
                key={s.id}
                type="button"
                onClick={() => goToDay(s.day_number)}
                aria-current={active ? 'step' : undefined}
                whileTap={{ scale: 0.9 }}
                animate={{ scale: active ? 1.06 : 1 }}
                transition={spring.snappy}
                className={cn(
                  'relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors duration-300',
                  done ? 'bg-olive text-white' : 'bg-sand-200 text-ink/60 hover:bg-sand-300',
                )}
              >
                {/* O anel do dia aberto é único e desliza entre os dias. */}
                {active && (
                  <motion.span
                    layoutId="journey-active-day"
                    className="absolute -inset-[3px] rounded-full ring-2 ring-ink"
                    transition={spring.snappy}
                  />
                )}
                <span className="relative">{done ? <CheckMark size={16} /> : s.day_number}</span>
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Etapa */}
      {step ? (
        <AnimatePresence mode="wait" initial={false}>
          <motion.article
            key={step.day_number}
            initial={{ opacity: 0, x: 24 * direction.current }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 * direction.current, transition: { duration: 0.12 } }}
            transition={{ duration: duration.base, ease: ease.out }}
            className="rounded-3xl bg-card p-6 shadow-subtle md:p-9"
          >
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sun-700">Dia {step.day_number}</p>
          <h2 className="mt-3 font-display text-2xl font-bold leading-snug text-ink">{step.title}</h2>

          {step.scripture_text && (
            <blockquote className="mt-6 rounded-xl border-l-2 border-sun bg-surface p-5">
              <p className="font-display italic leading-relaxed text-ink">“{step.scripture_text}”</p>
              <footer className="mt-3 text-sm text-muted-foreground">{step.scripture_reference}</footer>
            </blockquote>
          )}

          <p className="mt-6 whitespace-pre-line text-[17px] leading-[1.75] text-ink/85">{step.content}</p>

          {step.reflection_question && (
            <div className="mt-7 rounded-xl bg-ink/[0.05] p-5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Para refletir</p>
              <p className="mt-2.5 font-display text-lg leading-snug text-ink">{step.reflection_question}</p>
            </div>
          )}

          {step.activity && (
            <div className="mt-5 rounded-xl border border-border/70 p-5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-sun-600">Atividade</p>
              <p className="mt-2.5 text-[15px] leading-relaxed text-ink/85">{step.activity}</p>
            </div>
          )}

          {step.suggested_prayer && (
            <div className="mt-5 rounded-2xl bg-surface shadow-subtle p-5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-sun-600">Oração</p>
              <p className="mt-2.5 font-display italic leading-relaxed text-ink/90">{step.suggested_prayer}</p>
            </div>
          )}

          {/* Anotação da etapa */}
          <div className="mt-8">
            <label htmlFor="nota" className="text-[11px] uppercase tracking-[0.16em] text-sun-600">
              Sua anotação (opcional)
            </label>
            <Textarea
              id="nota"
              value={note || (progress.notes?.[String(activeDay)] ?? '')}
              onChange={(e) => setNote(e.target.value)}
              placeholder="O que esta etapa deixou?"
              className="mt-3 min-h-[100px]"
              maxLength={2000}
            />
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-7">
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => goToDay(Math.max(1, activeDay - 1))}
                disabled={activeDay === 1}
              >
                <ChevronLeft className="h-4 w-4" /> Anterior
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => goToDay(Math.min(journey.duration_days, activeDay + 1))}
                disabled={activeDay >= steps.length}
              >
                Próxima <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            {completedDays.has(activeDay) ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-olive-100 px-4 py-2.5 text-sm font-semibold text-olive-600">
                <CheckMark size={16} /> Etapa concluída
              </span>
            ) : (
              <Button onClick={handleComplete} loading={pending}>
                <Check className="h-4 w-4" /> Concluir etapa
              </Button>
            )}
          </div>
          </motion.article>
        </AnimatePresence>
      ) : (
        <div className="rounded-3xl border border-dashed border-border p-10 text-center">
          <p className="font-display text-lg text-ink">Etapa ainda não publicada</p>
          <p className="mt-2 text-sm text-muted-foreground">
            O conteúdo do dia {activeDay} será disponibilizado em breve.
          </p>
        </div>
      )}
    </div>
  )
}
