import { Lock } from 'lucide-react'
import { PrayerJournal } from '@/components/app/prayer-journal'
import { PrayerStats, CategoryBreakdown } from '@/components/app/prayer-stats'
import { Reveal } from '@/components/motion/reveal'
import { requireOnboarded } from '@/lib/auth'
import { listPrayerEntries, summarize } from '@/lib/data/prayers'
import { CATEGORY_SHORT_LABEL } from '@/lib/prayer-categories'
import { listCompletedProgress } from '@/lib/data/devotionals'
import { countCompletedJourneys } from '@/lib/data/journeys'

export const metadata = { title: 'Diário espiritual' }
export const dynamic = 'force-dynamic'

export default async function OracaoPage() {
  const ctx = await requireOnboarded()

  const [entries, completed, journeysDone] = await Promise.all([
    listPrayerEntries(ctx.userId),
    listCompletedProgress(ctx.userId, 365),
    countCompletedJourneys(ctx.userId),
  ])

  const summary = summarize(entries)

  // Dias distintos com devocional concluído — um dia com duas leituras conta uma vez.
  const devotionalDays = new Set(
    completed.map((p) => (p as { completed_on: string }).completed_on).filter(Boolean),
  ).size

  const metrics = [
    { key: 'devocionais', label: 'Devoções', value: devotionalDays, color: 'bg-sun' },
    { key: 'oracoes', label: 'Orações', value: summary.total - gratitudeCount(entries), color: 'bg-blush-300' },
    { key: 'gratidao', label: 'Gratidão', value: gratitudeCount(entries), color: 'bg-olive' },
    { key: 'jornadas', label: 'Jornadas', value: journeysDone, color: 'bg-lilac-300' },
  ]

  return (
    <div className="space-y-6">
      <Reveal className="text-center">
        <h1 className="font-display text-display-sm font-bold text-ink">Diário espiritual</h1>
        <p className="mx-auto mt-2 max-w-[40ch] text-[13px] leading-relaxed text-muted-foreground">
          <Lock className="mr-1.5 inline-block h-3.5 w-3.5 -translate-y-px" aria-hidden />
          Um espaço privado. Nem a equipe do SELAH tem acesso a estes registros.
        </p>
      </Reveal>

      <PrayerStats total={summary.total} metrics={metrics} />

      <CategoryBreakdown
        items={summary.byCategory.map((c) => ({ label: CATEGORY_SHORT_LABEL[c.category], count: c.count }))}
      />

      <PrayerJournal entries={entries} />
    </div>
  )
}

function gratitudeCount(entries: { kind: string }[]) {
  return entries.filter((e) => e.kind === 'gratidao').length
}
