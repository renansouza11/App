const STATS = [
  { value: '8 min', label: 'é o tempo médio de um devocional SELAH' },
  { value: '6 jornadas', label: 'guiadas para casais, famílias e individuais' },
  { value: 'Todos os dias', label: 'um conteúdo novo esperando sua família' },
]

export function StatsStrip() {
  return (
    <section className="border-y border-border/70 bg-surface py-10">
      <div className="selah-container grid gap-8 sm:grid-cols-3">
        {STATS.map((s) => (
          <div key={s.value} className="text-center sm:text-left">
            <p className="font-display text-2xl text-ink">{s.value}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
