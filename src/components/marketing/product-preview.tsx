import { BookOpen, Check, Flame, Heart } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Moldura de telefone usada nas demonstrações da landing. */
function PhoneFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('relative mx-auto w-full max-w-[320px]', className)}>
      <div className="rounded-[2.5rem] border-[10px] border-forest bg-forest p-0 shadow-lifted">
        <div className="relative overflow-hidden rounded-[1.9rem] bg-cream">
          <div className="flex items-center justify-between px-6 pb-1 pt-4 text-[11px] font-medium text-forest">
            <span>9:41</span>
            <span className="flex items-center gap-1" aria-hidden>
              <span className="h-2.5 w-3.5 rounded-[2px] border border-forest/60" />
            </span>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

const DAYS = [
  { d: 'S', n: 8 }, { d: 'T', n: 9 }, { d: 'Q', n: 10 },
  { d: 'Q', n: 11, active: true }, { d: 'S', n: 12 }, { d: 'S', n: 13 }, { d: 'D', n: 14 },
]

/** Demonstração: tela inicial do app. */
export function DashboardPreview({ className }: { className?: string }) {
  return (
    <PhoneFrame className={className}>
      <div className="px-5 pb-6 pt-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Quinta-feira, 11</p>
            <h3 className="mt-1 font-serif text-[22px] leading-tight text-forest">Boa noite, Ana</h3>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-forest text-[11px] font-medium text-cream">AM</div>
        </div>

        {/* Faixa da semana */}
        <div className="mt-5 flex justify-between">
          {DAYS.map((day, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground">{day.d}</span>
              <span
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-medium transition-colors',
                  day.active ? 'bg-forest text-cream' : 'bg-paper text-forest/60',
                )}
              >
                {day.n}
              </span>
              {i < 3 && <span className="h-1 w-1 rounded-full bg-gold" aria-hidden />}
            </div>
          ))}
        </div>

        {/* Cartão principal */}
        <div className="mt-5 overflow-hidden rounded-2xl bg-forest p-5 text-cream">
          <p className="text-[10px] uppercase tracking-[0.16em] text-gold-300">Devocional de hoje</p>
          <p className="mt-2.5 font-serif text-[19px] leading-snug">O descanso que restaura</p>
          <p className="mt-1.5 text-[12px] text-cream/60">Salmos 23:1-3 · 5 min</p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-[12px] font-medium text-forest">
            Começar devocional
          </div>
        </div>

        {/* Cartões secundários */}
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-paper p-3.5">
            <Flame className="h-4 w-4 text-gold" />
            <p className="mt-2 font-serif text-[17px] text-forest">12 dias</p>
            <p className="text-[11px] text-muted-foreground">de constância</p>
          </div>
          <div className="rounded-2xl bg-paper p-3.5">
            <Heart className="h-4 w-4 text-gold" />
            <p className="mt-2 font-serif text-[17px] text-forest">7</p>
            <p className="text-[11px] text-muted-foreground">orações respondidas</p>
          </div>
        </div>

        {/* Jornada */}
        <div className="mt-3 rounded-2xl bg-paper p-4">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-forest">7 dias de oração em família</p>
            <span className="text-[11px] text-gold-600">4/7</span>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-forest/10">
            <div className="h-full w-[57%] rounded-full bg-gold" />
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
      <div className="px-5 pb-6 pt-3">
        <div className="flex items-center gap-1.5">
          <span className="h-px w-8 bg-gold" />
          <span className="text-[10px] uppercase tracking-[0.16em] text-gold-600">Descanso</span>
        </div>
        <h3 className="mt-3 font-serif text-[24px] leading-tight text-forest">O descanso que restaura</h3>

        <div className="mt-4 rounded-2xl border-l-2 border-gold bg-paper p-4">
          <p className="font-serif text-[14px] italic leading-relaxed text-forest">
            “O SENHOR é o meu pastor; nada me faltará. Deitar-me faz em verdes pastos, guia-me mansamente a águas tranquilas.”
          </p>
          <p className="mt-2.5 text-[11px] text-muted-foreground">Salmos 23:1-2</p>
        </div>

        <p className="mt-4 text-[13px] leading-relaxed text-forest/75">
          Há uma diferença entre parar e descansar. Parar é ausência de movimento; descansar é presença de confiança…
        </p>

        <div className="mt-4 rounded-2xl bg-forest/[0.05] p-4">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Para refletir</p>
          <p className="mt-1.5 font-serif text-[14px] leading-snug text-forest">
            Em que área da sua vida você tem sido pastor de si mesmo?
          </p>
        </div>

        <div className="mt-3 flex gap-2">
          <div className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-forest py-2.5 text-[12px] font-medium text-cream">
            <Check className="h-3.5 w-3.5" /> Concluir
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-paper">
            <BookOpen className="h-4 w-4 text-forest/60" />
          </div>
        </div>
      </div>
    </PhoneFrame>
  )
}
