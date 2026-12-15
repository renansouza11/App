import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { ActivityRunner } from '@/components/app/activity-runner'
import { requireOnboarded } from '@/lib/auth'
import { getFamilyActivityBySlug, listActivityLog } from '@/lib/data/family'
import { tierAtLeast } from '@/lib/plans'
import type { PlanTier } from '@/types/database'

export default async function FamilyActivityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const ctx = await requireOnboarded()
  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier
  if (!tierAtLeast(tier, 'family')) redirect('/app/familia')

  const activity = await getFamilyActivityBySlug(slug)
  if (!activity) notFound()

  const log = await listActivityLog(ctx.profile.family_id!)
  const alreadyDone = log.some((l) => l.activity_id === activity.id && l.completed_at)

  return (
    <div className="mx-auto max-w-[720px]">
      <Link
        href="/app/familia"
        className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-forest"
      >
        <ArrowLeft className="h-4 w-4" /> Família
      </Link>

      <header>
        <div className="flex flex-wrap items-center gap-2">
          {activity.theme && <Badge variant="gold">{activity.theme}</Badge>}
          <Badge variant="muted">{activity.duration_minutes} min</Badge>
        </div>
        <h1 className="mt-4 text-display-md text-balance">{activity.title}</h1>
        {activity.description && (
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">{activity.description}</p>
        )}
      </header>

      <div className="mt-9 space-y-6">
        {activity.scripture_reference && (
          <section className="rounded-2xl border-l-2 border-gold bg-paper p-6">
            <p className="text-[11px] uppercase tracking-[0.16em] text-gold-600">Passagem</p>
            <p className="mt-2.5 font-serif text-lg text-forest">{activity.scripture_reference}</p>
          </section>
        )}

        {activity.guardian_reflection && (
          <section>
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-gold-600">Para os responsáveis</h2>
            <p className="mt-3 text-[17px] leading-[1.75] text-forest/85">{activity.guardian_reflection}</p>
          </section>
        )}

        {activity.conversation_question && (
          <section className="rounded-2xl bg-forest/[0.05] p-6">
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Para conversar</h2>
            <p className="mt-3 font-serif text-xl leading-snug text-forest">{activity.conversation_question}</p>
          </section>
        )}

        {activity.activity_instructions && (
          <section className="rounded-2xl border border-border/70 p-6">
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-gold-600">Como fazer</h2>
            <p className="mt-3 whitespace-pre-line text-[16px] leading-relaxed text-forest/85">
              {activity.activity_instructions}
            </p>
          </section>
        )}

        {activity.suggested_prayer && (
          <section className="rounded-2xl border border-border/70 bg-paper p-6">
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-gold-600">Oração sugerida</h2>
            <p className="mt-3 font-serif text-[17px] italic leading-relaxed text-forest/90">{activity.suggested_prayer}</p>
          </section>
        )}
      </div>

      <ActivityRunner activityId={activity.id} alreadyDone={alreadyDone} />
    </div>
  )
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const activity = await getFamilyActivityBySlug(slug)
  return { title: activity?.title ?? 'Atividade em família' }
}
