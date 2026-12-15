import { ArrowRight, BookOpen, Check, Flame, Heart } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Molduras de telefone usadas nas demonstrações da landing.
 *
 * O que aparece aqui espelha as telas reais do aplicativo — mesma paleta,
 * mesma hierarquia, mesmos elementos. Nenhuma funcionalidade é mostrada aqui
 * que não exista no produto.
 */
function PhoneFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('relative mx-auto w-full max-w-[320px]', className)}>
      <div className="rounded-[2.5rem] border-[10px] border-ink bg-ink p-0 shadow-lifted">
        <div className="relative overflow-hidden rounded-[1.9rem] bg-background">
          <div className="flex items-center justify-between px-6 pb-1 pt-4 text-[11px] font-medium text-ink">
            <span>9:41</span>
            <span className="flex items-center gap-1" aria-hidden>
              <span className="h-2.5 w-3.5 rounded-[2px] border border-ink/60" />
            </span>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

const DAYS = [
  { d: 'S', n: 8, done: true }, { d: 'T', n: 9, done: true }, { d: 'Q', n: 10, done: true },
  { d: 'Q', n: 11, active: true }, { d: 'S', n: 12 }, { d: 'S', n: 13 }, { d: 'D', n: 14 },
]

/** Demonstração: tela inicial do app. */
export function DashboardPreview({ className }: { className?: string }) {
  return (
    <PhoneFrame className={className}>
      <div className="px-4 pb-6 pt-3">
        <div className="flex items-start justify-between px-1">
          <div>
            <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Quinta-feira, 11</p>
            <h3 className="mt-1 font-display text-[22px] font-bold leading-tight text-ink">Boa noite, Ana</h3>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-[11px] font-medium text-surface">AM</div>
        </div>

        {/* Faixa da semana */}
        <div className="mt-4 rounded-3xl bg-surface p-3 shadow-subtle">
          <div className="flex justify-between">
            {DAYS.map((day, i) => (
              <div key={i} className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] text-muted-foreground">{day.d}</span>
                <span
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-semibold',
                    day.active ? 'bg-sun text-ink shadow-sun' : 'bg-sand-200 text-ink/60',
                  )}
                >
                  {day.n}
                </span>
                <span
                  className={cn('h-1 w-1 rounded-full', day.done ? 'bg-sun' : 'bg-transparent')}
                  aria-hidden
                />
              </div>
            ))}
          </div>
        </div>

        {/* Cartão principal */}
        <div className="mt-3 overflow-hidden rounded-3xl bg-sun p-5 text-ink shadow-sun">
          <p className="text-[10px] uppercase tracking-[0.16em] text-ink/55">Seu momento com Deus</p>
          <p className="mt-2 font-display text-[19px] font-bold leading-snug">O descanso que restaura</p>
          <p className="mt-1.5 text-[12px] text-ink/65">Salmos 23:1-3 · 5 min</p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[12px] font-semibold text-surface">
            Começar devocional <ArrowRight className="h-3 w-3" />
          </div>
        </div>

        {/* Cartões secundários */}
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-3xl bg-sun-100 p-3.5">
            <Flame className="h-4 w-4 text-sun-600" />
            <p className="mt-2 font-display text-[17px] font-bold text-ink">12 dias</p>
            <p className="text-[11px] text-muted-foreground">de constância</p>
          </div>
          <div className="rounded-3xl bg-olive-100 p-3.5">
            <Heart className="h-4 w-4 text-olive-600" />
            <p className="mt-2 font-display text-[17px] font-bold text-ink">7</p>
            <p className="text-[11px] text-muted-foreground">orações respondidas</p>
          </div>
        </div>

        {/* Jornada */}
        <div className="mt-3 rounded-3xl bg-surface p-4 shadow-subtle">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-semibold text-ink">7 dias de oração em família</p>
            <span className="text-[11px] text-muted-foreground">4/7</span>
          </div>
          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-sand-300">
            <div className="h-full w-[57%] rounded-full bg-sun" />
          </div>
        </div>
      </div>
    </PhoneFrame>
  )
}

/** Demonstração: leitura de um devocional. */
export function DevotionalPreview({ className }: { className?: string }) {
  return (
    <PhoneFrame className={className}>
      <div className="px-4 pb-6 pt-3">
        <div className="flex items-center gap-1.5 px-1">
          <span className="h-px w-8 bg-sun" />
          <span className="text-[10px] uppercase tracking-[0.16em] text-sun-600">Descanso</span>
        </div>
        <h3 className="mt-3 px-1 font-display text-[24px] font-bold leading-tight text-ink">O descanso que restaura</h3>

        <div className="mt-4 rounded-3xl border-l-[3px] border-sun bg-surface p-4 shadow-subtle">
          <p className="font-display text-[14px] italic leading-relaxed text-ink">
            “O SENHOR é o meu pastor; nada me faltará. Deitar-me faz em verdes pastos, guia-me mansamente a águas tranquilas.”
          </p>
          <p className="mt-2.5 text-[11px] text-muted-foreground">Salmos 23:1-2</p>
        </div>

        <p className="mt-4 px-1 text-[13px] leading-relaxed text-ink/75">
          Há uma diferença entre parar e descansar. Parar é ausência de movimento; descansar é presença de confiança…
        </p>

        <div className="mt-4 rounded-3xl bg-lilac-100 p-4">
          <p className="text-[10px] uppercase tracking-[0.14em] text-ink/55">Para refletir</p>
          <p className="mt-1.5 font-display text-[14px] font-semibold leading-snug text-ink">
            Em que área da sua vida você tem sido pastor de si mesmo?
          </p>
        </div>

        <div className="mt-3 flex gap-2">
          <div className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-sun py-2.5 text-[12px] font-semibold text-ink shadow-sun">
            <Check className="h-3.5 w-3.5" /> Concluir
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface shadow-subtle">
            <BookOpen className="h-4 w-4 text-ink/60" />
          </div>
        </div>
      </div>
    </PhoneFrame>
  )
}
