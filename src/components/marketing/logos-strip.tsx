import { RevealGroup, RevealItem } from '@/components/motion'

const STATS = [
  { value: '8 min', label: 'é o tempo médio de um devocional SELAH' },
  { value: '6 jornadas', label: 'guiadas para casais, famílias e individuais' },
  { value: 'Todos os dias', label: 'um conteúdo novo esperando sua família' },
]

export function StatsStrip() {
  return (
    <section className="bg-background pb-6">
      <RevealGroup whenVisible className="selah-container grid gap-4 sm:grid-cols-3">
        {STATS.map((s) => (
          <RevealItem key={s.value} className="rounded-3xl bg-surface p-6 shadow-subtle">
            <p className="font-display text-2xl font-bold text-ink">{s.value}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.label}</p>
          </RevealItem>
        ))}
      </RevealGroup>
    </section>
  )
}
