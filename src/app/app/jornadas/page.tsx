import Link from 'next/link'
import { Compass, Lock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { EmptyState } from '@/components/ui/empty-state'
import { Pressable, Reveal, RevealGroup, RevealItem } from '@/components/motion'
import { requireOnboarded } from '@/lib/auth'
import { listJourneys } from '@/lib/data/journeys'
import { createClient } from '@/lib/supabase/server'
import { tierAtLeast } from '@/lib/plans'
import type { JourneyProgress, PlanTier } from '@/types/database'

export const metadata = { title: 'Jornadas' }
export const dynamic = 'force-dynamic'

const AUDIENCE_LABEL: Record<string, string> = {
  individual: 'Individual',
  couple: 'Casal',
  family: 'Família',
  kids: 'Crianças',
}

export default async function JornadasPage() {
  const ctx = await requireOnboarded()
  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier
  const hasPaid = tierAtLeast(tier, 'individual')

  const supabase = await createClient()
  const [journeys, { data: progressRows }] = await Promise.all([
    listJourneys(),
    supabase.from('journey_progress').select('*').eq('user_id', ctx.userId),
  ])

  const progressByJourney = new Map<string, JourneyProgress>(
    ((progressRows ?? []) as JourneyProgress[]).map((p) => [p.journey_id, p]),
  )

  return (
    <div>
      <Reveal>
        <header className="mb-8">
          <h1 className="text-display-sm">Jornadas espirituais</h1>
          <p className="mt-2.5 text-[15px] text-muted-foreground">
            Caminhos com início, meio e fim. Você retoma de onde parou.
          </p>
        </header>
      </Reveal>

      {journeys.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-5 w-5" />}
          title="Nenhuma jornada publicada"
          description="Assim que houver conteúdo disponível, ele aparece aqui."
        />
      ) : (
        <RevealGroup className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {journeys.map((journey) => {
            const progress = progressByJourney.get(journey.id)
            const locked = journey.is_premium && !hasPaid
            const pct = progress ? (progress.completed_days.length / journey.duration_days) * 100 : 0

            return (
              <RevealItem key={journey.id}>
                <Pressable className="h-full">
                  <Link
                    href={`/app/jornadas/${journey.slug ?? journey.id}`}
                    className="group flex h-full flex-col rounded-3xl bg-card p-6 shadow-subtle transition-shadow duration-300 ease-selah hover:shadow-soft"
                  >
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <Badge variant="muted">{AUDIENCE_LABEL[journey.audience]}</Badge>
                      {locked ? (
                        <Badge variant="gold"><Lock /> Assinantes</Badge>
                      ) : progress?.completed_at ? (
                        <Badge variant="success">Concluída</Badge>
                      ) : progress ? (
                        <Badge variant="outline">Em andamento</Badge>
                      ) : null}
                    </div>

                    <h2 className="font-display text-lg leading-snug text-ink">{journey.title}</h2>
                    {journey.subtitle && <p className="mt-1.5 text-[13px] text-sun-600">{journey.subtitle}</p>}

                    <p className="mt-3 line-clamp-3 flex-1 text-[14px] leading-relaxed text-muted-foreground">
                      {journey.description}
                    </p>

                    <div className="mt-5">
                      {progress ? (
                        <>
                          <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                            <span>{progress.completed_days.length} de {journey.duration_days} dias</span>
                            <span>{Math.round(pct)}%</span>
                          </div>
                          <Progress value={pct} />
                        </>
                      ) : (
                        <p className="text-xs text-muted-foreground">{journey.duration_days} dias · {journey.duration_days} etapas</p>
                      )}
                    </div>
                  </Link>
                </Pressable>
              </RevealItem>
            )
          })}
        </RevealGroup>
      )}
    </div>
  )
}
