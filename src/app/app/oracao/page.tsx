import { PrayerJournal } from '@/components/app/prayer-journal'
import { requireOnboarded } from '@/lib/auth'
import { listPrayerEntries, summarize, CATEGORY_LABEL } from '@/lib/data/prayers'
import { CATEGORY_SHORT_LABEL } from '@/lib/prayer-categories'

export const metadata = { title: 'Diário de oração' }
export const dynamic = 'force-dynamic'

export default async function OracaoPage() {
  const ctx = await requireOnboarded()
  const entries = await listPrayerEntries(ctx.userId)
  const summary = summarize(entries)

  const maxCategory = Math.max(1, ...summary.byCategory.map((c) => c.count))

  return (
    <div>
      <header className="mb-8">
        <h1 className="text-display-sm">Diário de oração</h1>
        <p className="mt-2.5 text-[15px] text-muted-foreground">
          Um espaço privado. Nem a equipe do SELAH tem acesso a estes registros.
        </p>
      </header>

      {/* Retrospectiva */}
      <section className="mb-8 grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <div className="rounded-2xl border border-border/70 bg-card p-6">
          <h2 className="mb-5 font-serif text-base text-forest">Retrospectiva</h2>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="font-serif text-2xl text-forest">{summary.total}</p>
              <p className="mt-1 text-[12px] leading-snug text-muted-foreground">registros</p>
            </div>
            <div>
              <p className="font-serif text-2xl text-forest">{summary.answered}</p>
              <p className="mt-1 text-[12px] leading-snug text-muted-foreground">respondidas</p>
            </div>
            <div>
              <p className="font-serif text-2xl text-forest">{summary.thisMonth}</p>
              <p className="mt-1 text-[12px] leading-snug text-muted-foreground">neste mês</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card p-6">
          <h2 className="mb-5 font-serif text-base text-forest">Por categoria</h2>
          {summary.byCategory.length === 0 ? (
            <p className="text-sm text-muted-foreground">Seus registros aparecerão aqui agrupados por tema.</p>
          ) : (
            // `items-stretch` é necessário: com `items-end`, as colunas teriam
            // altura de conteúdo e a barra, medida em porcentagem, não teria
            // contra o que resolver.
            <div className="flex h-[132px] items-stretch gap-3">
              {summary.byCategory.map((c) => {
                const height = Math.max(8, (c.count / maxCategory) * 86)
                return (
                <div key={c.category} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <div className="relative w-full flex-1">
                    <span
                      className="absolute inset-x-0 text-center text-[11px] text-forest/70"
                      style={{ bottom: `calc(${height}% + 4px)` }}
                      aria-hidden
                    >
                      {c.count}
                    </span>
                    <div
                      className="absolute inset-x-0 bottom-0 rounded-t-lg bg-gold/70 transition-all duration-700 ease-selah"
                      style={{ height: `${height}%` }}
                      role="img"
                      aria-label={`${CATEGORY_LABEL[c.category]}: ${c.count}`}
                    />
                  </div>
                  <span className="w-full break-words px-0.5 text-center text-[10px] leading-tight text-muted-foreground">
                    {CATEGORY_SHORT_LABEL[c.category]}
                  </span>
                </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      <PrayerJournal entries={entries} />
    </div>
  )
}
