'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, ChevronLeft, ChevronRight, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { completeStepAction, startJourneyAction } from '@/lib/actions/journeys'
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
      if (!result.completed && activeDay < journey.duration_days) setActiveDay(activeDay + 1)
      router.refresh()
    })
  }

  // Ainda não iniciada
  if (!progress) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card p-8 text-center">
        <h2 className="font-serif text-xl text-forest">Pronto para começar?</h2>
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
              <Button asChild size="lg"><a href="/app/assinatura">Ver planos</a></Button>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Progresso */}
      <div className="rounded-2xl border border-border/70 bg-card p-6">
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="text-forest">{completedDays.size} de {journey.duration_days} etapas</span>
          <span className="text-muted-foreground">{Math.round(pct)}%</span>
        </div>
        <Progress value={pct} />

        {/* Seletor de dias */}
        <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
          {steps.map((s) => {
            const done = completedDays.has(s.day_number)
            const active = s.day_number === activeDay
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveDay(s.day_number)}
                aria-current={active ? 'step' : undefined}
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-sm transition-all duration-300 ease-selah',
                  active && 'ring-2 ring-gold ring-offset-2 ring-offset-card',
                  done
                    ? 'border-forest bg-forest text-cream'
                    : 'border-border bg-paper text-forest/60 hover:border-forest/30',
                )}
              >
                {done ? <Check className="h-4 w-4" /> : s.day_number}
              </button>
            )
          })}
        </div>
      </div>

      {/* Etapa */}
      {step ? (
        <article className="rounded-2xl border border-border/70 bg-card p-7 md:p-9">
          <p className="text-[11px] uppercase tracking-[0.16em] text-gold-600">Dia {step.day_number}</p>
          <h2 className="mt-3 font-serif text-2xl leading-snug text-forest">{step.title}</h2>

          {step.scripture_text && (
            <blockquote className="mt-6 rounded-xl border-l-2 border-gold bg-paper p-5">
              <p className="font-serif italic leading-relaxed text-forest">“{step.scripture_text}”</p>
              <footer className="mt-3 text-sm text-muted-foreground">{step.scripture_reference}</footer>
            </blockquote>
          )}

          <p className="mt-6 whitespace-pre-line text-[17px] leading-[1.75] text-forest/85">{step.content}</p>

          {step.reflection_question && (
            <div className="mt-7 rounded-xl bg-forest/[0.05] p-5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Para refletir</p>
              <p className="mt-2.5 font-serif text-lg leading-snug text-forest">{step.reflection_question}</p>
            </div>
          )}

          {step.activity && (
            <div className="mt-5 rounded-xl border border-border/70 p-5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-gold-600">Atividade</p>
              <p className="mt-2.5 text-[15px] leading-relaxed text-forest/85">{step.activity}</p>
            </div>
          )}

          {step.suggested_prayer && (
            <div className="mt-5 rounded-xl border border-border/70 bg-paper p-5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-gold-600">Oração</p>
              <p className="mt-2.5 font-serif italic leading-relaxed text-forest/90">{step.suggested_prayer}</p>
            </div>
          )}

          {/* Anotação da etapa */}
          <div className="mt-8">
            <label htmlFor="nota" className="text-[11px] uppercase tracking-[0.16em] text-gold-600">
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
                onClick={() => setActiveDay(Math.max(1, activeDay - 1))}
                disabled={activeDay === 1}
              >
                <ChevronLeft className="h-4 w-4" /> Anterior
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveDay(Math.min(journey.duration_days, activeDay + 1))}
                disabled={activeDay >= steps.length}
              >
                Próxima <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            {completedDays.has(activeDay) ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-forest/[0.07] px-4 py-2.5 text-sm text-forest">
                <Check className="h-4 w-4 text-gold-600" /> Etapa concluída
              </span>
            ) : (
              <Button onClick={handleComplete} loading={pending}>
                <Check className="h-4 w-4" /> Concluir etapa
              </Button>
            )}
          </div>
        </article>
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="font-serif text-lg text-forest">Etapa ainda não publicada</p>
          <p className="mt-2 text-sm text-muted-foreground">
            O conteúdo do dia {activeDay} será disponibilizado em breve.
          </p>
        </div>
      )}
    </div>
  )
}
