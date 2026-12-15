import Link from 'next/link'
import { ArrowRight, BookOpen, Compass, HandHeart, NotebookPen, Sparkles, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { EmptyState } from '@/components/ui/empty-state'
import { WeekStrip } from '@/components/app/week-strip'
import { MomentCard, StreakRail } from '@/components/app/moment-card'
import { QuickMoments } from '@/components/app/quick-moments'
import { Reveal, RevealGroup, RevealItem } from '@/components/motion/reveal'
import { AnimatedNumber } from '@/components/motion/animated-number'
import { requireOnboarded } from '@/lib/auth'
import { capabilitiesFor } from '@/lib/plans'
import { getTodayDevotional, getWeekActivity, getStreak, getProgressFor } from '@/lib/data/devotionals'
import { listActiveJourneys } from '@/lib/data/journeys'
import { listPrayerEntries, summarize } from '@/lib/data/prayers'
import { listFamilyActivities } from '@/lib/data/family'
import { GOAL_LABEL } from '@/lib/onboarding'
import type { DevotionalAudience, PlanTier } from '@/types/database'

export const metadata = { title: 'Início' }
export const dynamic = 'force-dynamic'

/** O público do devocional segue a preferência declarada no onboarding. */
function audienceFor(mode: string | undefined, hasChildren: boolean): DevotionalAudience {
  if (mode === 'familia') return 'family'
  if (mode === 'ambos' && hasChildren) return 'family'
  return 'individual'
}

function SectionTitle({ children, href, linkLabel = 'Ver todas' }: { children: React.ReactNode; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-3">
      <h2 className="font-display text-[17px] font-bold text-ink">{children}</h2>
      {href && (
        <Link
          href={href}
          className="text-[13px] font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-ink hover:underline"
        >
          {linkLabel}
        </Link>
      )}
    </div>
  )
}

export default async function DashboardPage() {
  const ctx = await requireOnboarded()
  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier
  const caps = capabilitiesFor(tier, ctx.subscription?.plan?.ai_monthly_quota ?? 0)

  const audience = audienceFor(ctx.preferences?.experience_mode, ctx.preferences?.has_children ?? false)

  const [devotional, weekDates, streak, journeys, prayers, activities] = await Promise.all([
    getTodayDevotional(audience),
    getWeekActivity(ctx.userId),
    getStreak(ctx.userId),
    listActiveJourneys(ctx.userId),
    listPrayerEntries(ctx.userId),
    caps.canAccessFamily ? listFamilyActivities() : Promise.resolve([]),
  ])

  const progress = devotional ? await getProgressFor(ctx.userId, devotional.id) : null
  const prayerSummary = summarize(prayers)
  const activeJourney = journeys[0]
  const nextActivity = activities[0]
  const goals = ctx.preferences?.goals ?? []

  return (
    <div className="space-y-8">
      {/* Semana */}
      <Reveal className="rounded-3xl bg-card p-4 shadow-subtle sm:p-5">
        <WeekStrip completedDates={weekDates} />
      </Reveal>

      {/* Cartão principal */}
      <section>
        <div className="flex gap-3">
          <div className="min-w-0 flex-1">
            <MomentCard
              title={devotional?.title}
              scripture={devotional?.scripture_reference}
              minutes={devotional?.reading_minutes}
              theme={devotional?.theme}
              href={devotional ? `/app/devocionais/${devotional.slug ?? devotional.id}` : undefined}
              done={Boolean(progress)}
            />
          </div>
          <StreakRail streak={streak} />
        </div>
      </section>

      {/* Pequenos momentos */}
      <section>
        <SectionTitle>Pequenos momentos</SectionTitle>
        <QuickMoments />
      </section>

      {/* Números reais do mês */}
      <RevealGroup className="grid grid-cols-3 gap-3" whenVisible>
        {[
          { value: streak, label: streak === 1 ? 'dia seguido' : 'dias seguidos', tint: 'bg-sun-100' },
          { value: prayerSummary.answered, label: 'orações respondidas', tint: 'bg-olive-100' },
          { value: prayerSummary.thisMonth, label: 'registros neste mês', tint: 'bg-lilac-100' },
        ].map((stat) => (
          <RevealItem key={stat.label} className={`rounded-3xl ${stat.tint} p-4`}>
            <p className="font-display text-[30px] font-bold leading-none text-ink">
              <AnimatedNumber value={stat.value} />
            </p>
            <p className="mt-2 text-[12px] leading-snug text-ink/60">{stat.label}</p>
          </RevealItem>
        ))}
      </RevealGroup>

      {/* Jornada + família */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Reveal whenVisible>
          <SectionTitle href="/app/jornadas">Jornada em andamento</SectionTitle>
          <div className="rounded-3xl bg-card p-6 shadow-subtle">
            {activeJourney ? (
              <div>
                <p className="font-display text-[18px] font-bold leading-snug text-ink">{activeJourney.journey.title}</p>
                <p className="mt-1.5 text-[13px] text-muted-foreground">
                  Dia {activeJourney.current_day} de {activeJourney.journey.duration_days}
                </p>
                <Progress
                  className="mt-4"
                  value={(activeJourney.completed_days.length / activeJourney.journey.duration_days) * 100}
                />
                <Button asChild variant="subtle" size="sm" className="mt-5">
                  <Link href={`/app/jornadas/${activeJourney.journey.slug ?? activeJourney.journey_id}`}>
                    Continuar jornada
                  </Link>
                </Button>
              </div>
            ) : (
              <EmptyState
                icon={<Compass className="h-5 w-5" />}
                title="Nenhuma jornada iniciada"
                description="Escolha um caminho de 7 a 30 dias e acompanhe o progresso."
                action={
                  <Button asChild variant="subtle" size="sm">
                    <Link href="/app/jornadas">Explorar jornadas</Link>
                  </Button>
                }
                className="border-0 px-0 py-4"
              />
            )}
          </div>
        </Reveal>

        <Reveal whenVisible>
          <SectionTitle href={caps.canAccessFamily ? '/app/familia' : undefined}>Próxima em família</SectionTitle>
          <div className="rounded-3xl bg-card p-6 shadow-subtle">
            {!caps.canAccessFamily ? (
              <div className="rounded-2xl bg-sun/20 p-5">
                <p className="text-[15px] font-bold text-ink">Disponível no plano Família</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink/65">
                  Atividades, devocionais para casais e o SELAH Kids.
                </p>
                <Button asChild size="sm" className="mt-4">
                  <Link href="/app/assinatura">Conhecer o plano</Link>
                </Button>
              </div>
            ) : nextActivity ? (
              <div>
                <p className="font-display text-[18px] font-bold leading-snug text-ink">{nextActivity.title}</p>
                <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{nextActivity.description}</p>
                <div className="mt-4 flex items-center gap-3 text-[12px] text-muted-foreground">
                  <span>{nextActivity.duration_minutes} min</span>
                  {nextActivity.theme && (<><span aria-hidden>·</span><span>{nextActivity.theme}</span></>)}
                </div>
                <Button asChild variant="subtle" size="sm" className="mt-5">
                  <Link href={`/app/familia/${nextActivity.slug ?? nextActivity.id}`}>Abrir atividade</Link>
                </Button>
              </div>
            ) : (
              <EmptyState
                icon={<Users className="h-5 w-5" />}
                title="Nada agendado"
                description="Explore as experiências e escolha uma para fazer com a sua família."
                className="border-0 px-0 py-4"
              />
            )}
          </div>
        </Reveal>
      </div>

      {/* Diário + recomendações */}
      <div className="grid gap-5 lg:grid-cols-[1fr_1.25fr]">
        <Reveal whenVisible>
          <SectionTitle href="/app/oracao" linkLabel="Abrir">Diário de oração</SectionTitle>
          <div className="rounded-3xl bg-card p-6 shadow-subtle">
            <div className="grid grid-cols-3 gap-4">
              {[
                { v: prayerSummary.total, l: 'registros' },
                { v: prayerSummary.answered, l: 'respondidas' },
                { v: prayerSummary.thisMonth, l: 'neste mês' },
              ].map((s) => (
                <div key={s.l}>
                  <p className="font-display text-[22px] font-bold text-ink">
                    <AnimatedNumber value={s.v} />
                  </p>
                  <p className="mt-1 text-[12px] leading-snug text-muted-foreground">{s.l}</p>
                </div>
              ))}
            </div>
            <Button asChild size="sm" className="mt-6 w-full">
              <Link href="/app/oracao?novo=pedido">
                <NotebookPen className="h-4 w-4" /> Registrar um pedido
              </Link>
            </Button>
          </div>
        </Reveal>

        <Reveal whenVisible>
          <SectionTitle>Recomendado para você</SectionTitle>
          <div className="rounded-3xl bg-card p-6 shadow-subtle">
            {goals.length > 0 && (
              <div className="mb-5 flex flex-wrap gap-2">
                {goals.slice(0, 3).map((g) => (
                  <Badge key={g} variant="muted">{GOAL_LABEL[g] ?? g}</Badge>
                ))}
              </div>
            )}
            <RevealGroup className="grid gap-3 sm:grid-cols-2" whenVisible>
              {[
                {
                  href: '/app/devocionais',
                  icon: BookOpen,
                  title: 'Biblioteca de devocionais',
                  text: 'Releia, favorite e acompanhe o histórico.',
                  tint: 'bg-blush-100',
                },
                {
                  href: '/app/jornadas',
                  icon: Sparkles,
                  title: 'Começar uma jornada',
                  text: 'De 7 a 30 dias, com progresso registrado.',
                  tint: 'bg-lilac-100',
                },
              ].map((c) => (
                <RevealItem key={c.href}>
                  <Link
                    href={c.href}
                    className={`group flex h-full flex-col rounded-2xl ${c.tint} p-4 transition-all duration-300 ease-selah hover:-translate-y-1 hover:shadow-soft active:scale-[0.98]`}
                  >
                    <c.icon className="h-[18px] w-[18px] text-ink/70" aria-hidden />
                    <p className="mt-3 text-[14px] font-bold text-ink">{c.title}</p>
                    <p className="mt-1 text-[12px] leading-snug text-ink/60">{c.text}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-ink/70">
                      Abrir
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </RevealItem>
              ))}
            </RevealGroup>
          </div>
        </Reveal>
      </div>

      <div className="flex items-center gap-2 pt-1 text-[12px] text-muted-foreground">
        <HandHeart className="h-3.5 w-3.5" aria-hidden />
        <span>Seus registros de oração são privados. Nem a equipe do SELAH tem acesso a eles.</span>
      </div>
    </div>
  )
}
