import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { JourneyPlayer } from '@/components/app/journey-player'
import { requireOnboarded } from '@/lib/auth'
import { getJourneyBySlug, getJourneyProgress } from '@/lib/data/journeys'
import { tierAtLeast } from '@/lib/plans'
import type { PlanTier } from '@/types/database'

export default async function JourneyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const ctx = await requireOnboarded()

  const journey = await getJourneyBySlug(slug)
  if (!journey) notFound()

  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier
  const canStart = !journey.is_premium || tierAtLeast(tier, 'individual')
  const progress = await getJourneyProgress(ctx.userId, journey.id)

  return (
    <div className="mx-auto max-w-[760px]">
      <Link
        href="/app/jornadas"
        className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Jornadas
      </Link>

      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="muted">{journey.duration_days} dias</Badge>
          {journey.is_premium && <Badge variant="gold">Assinantes</Badge>}
        </div>
        <h1 className="mt-4 text-display-md text-balance">{journey.title}</h1>
        {journey.subtitle && <p className="mt-2 text-[15px] text-ink/65">{journey.subtitle}</p>}
        {journey.description && (
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">{journey.description}</p>
        )}
        {journey.objective && (
          <div className="mt-6 rounded-2xl bg-surface shadow-subtle p-5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-sun-600">Objetivo</p>
            <p className="mt-2 text-[15px] leading-relaxed text-ink/85">{journey.objective}</p>
          </div>
        )}
      </header>

      <JourneyPlayer journey={journey} steps={journey.steps} progress={progress} canStart={canStart} />
    </div>
  )
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const journey = await getJourneyBySlug(slug)
  return { title: journey?.title ?? 'Jornada' }
}
