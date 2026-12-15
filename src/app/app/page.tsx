import Link from 'next/link'
import { ArrowRight, BookOpen, Compass, Flame, HandHeart, Sparkles, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { EmptyState } from '@/components/ui/empty-state'
import { WeekStrip } from '@/components/app/week-strip'
import { StatCard } from '@/components/app/stat-card'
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
    <div className="space-y-6">
      {/* Cartão principal — o devocional de hoje */}
      <section className="overflow-hidden rounded-[1.75rem] forest-surface">
        <div className="p-7 md:p-9">
          <p className="text-[11px] uppercase tracking-[0.16em] text-gold-300">
            Seu momento com Deus começa aqui
          </p>

          {devotional ? (
            <>
              <h2 className="mt-4 max-w-2xl text-display-sm text-balance text-cream">{devotional.title}</h2>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-cream/60">
                <span>{devotional.scripture_reference}</span>
                <span aria-hidden>·</span>
                <span>{devotional.reading_minutes} min de leitura</span>
                {devotional.theme && (
                  <>
                    <span aria-hidden>·</span>
                    <span>{devotional.theme}</span>
                  </>
                )}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button asChild variant="gold" size="lg">
                  <Link href={`/app/devocionais/${devotional.slug ?? devotional.id}`}>
                    {progress ? 'Reler devocional' : 'Começar devocional'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                {progress && (
                  <Badge variant="light">Concluído hoje</Badge>
                )}
              </div>
            </>
          ) : (
            <div className="mt-5">
              <h2 className="text-display-sm text-cream">Nenhum devocional disponível ainda</h2>
              <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-cream/60">
                O catálogo ainda não tem conteúdo publicado para o seu perfil. Assim que houver, ele aparece aqui.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Semana e números */}
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <section className="rounded-2xl border border-border/70 bg-card p-6">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-serif text-base text-forest">Sua semana</h3>
            <span className="text-xs text-muted-foreground">{weekDates.length} de 7 dias</span>
          </div>
          <WeekStrip completedDates={weekDates} />
        </section>

        <div className="grid grid-cols-2 gap-5">
          <StatCard icon={<Flame className="h-[18px] w-[18px]" />} value={`${streak}`} label={streak === 1 ? 'dia de constância' : 'dias de constância'} />
          <StatCard icon={<HandHeart className="h-[18px] w-[18px]" />} value={`${prayerSummary.answered}`} label="orações respondidas" />
        </div>
      </div>

      {/* Jornada + família */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-border/70 bg-card p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h3 className="font-serif text-base text-forest">Jornada em andamento</h3>
            <Link href="/app/jornadas" className="text-xs text-muted-foreground underline underline-offset-4 hover:text-forest">
              Ver todas
            </Link>
          </div>

          {activeJourney ? (
            <div>
              <p className="font-serif text-lg leading-snug text-forest">{activeJourney.journey.title}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">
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
              className="border-0 px-0 py-6"
            />
          )}
        </section>

        <section className="rounded-2xl border border-border/70 bg-card p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h3 className="font-serif text-base text-forest">Próxima atividade em família</h3>
            {caps.canAccessFamily && (
              <Link href="/app/familia" className="text-xs text-muted-foreground underline underline-offset-4 hover:text-forest">
                Ver todas
              </Link>
            )}
          </div>

          {!caps.canAccessFamily ? (
            <div className="rounded-xl border border-gold/25 bg-gold/[0.06] p-5">
              <p className="text-[15px] font-medium text-forest">Disponível no plano Família</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                Atividades, devocionais para casais e o SELAH Kids.
              </p>
              <Button asChild size="sm" className="mt-4">
                <Link href="/app/assinatura">Conhecer o plano</Link>
              </Button>
            </div>
          ) : nextActivity ? (
            <div>
              <p className="font-serif text-lg leading-snug text-forest">{nextActivity.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{nextActivity.description}</p>
              <div className="mt-4 flex items-center gap-3 text-xs text-muted-foreground">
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
              className="border-0 px-0 py-6"
            />
          )}
        </section>
      </div>

      {/* Diário + recomendações */}
      <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
        <section className="rounded-2xl border border-border/70 bg-card p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h3 className="font-serif text-base text-forest">Diário de oração</h3>
            <Link href="/app/oracao" className="text-xs text-muted-foreground underline underline-offset-4 hover:text-forest">
              Abrir
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="font-serif text-xl text-forest">{prayerSummary.total}</p>
              <p className="mt-1 text-[12px] leading-snug text-muted-foreground">registros</p>
            </div>
            <div>
              <p className="font-serif text-xl text-forest">{prayerSummary.answered}</p>
              <p className="mt-1 text-[12px] leading-snug text-muted-foreground">respondidas</p>
            </div>
            <div>
              <p className="font-serif text-xl text-forest">{prayerSummary.thisMonth}</p>
              <p className="mt-1 text-[12px] leading-snug text-muted-foreground">neste mês</p>
            </div>
          </div>
          <Button asChild variant="subtle" size="sm" className="mt-6 w-full">
            <Link href="/app/oracao">Registrar um pedido</Link>
          </Button>
        </section>

        <section className="rounded-2xl border border-border/70 bg-card p-6">
          <h3 className="mb-5 font-serif text-base text-forest">Recomendado para você</h3>
          {goals.length > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {goals.slice(0, 3).map((g) => (
                <Badge key={g} variant="muted">{GOAL_LABEL[g] ?? g}</Badge>
              ))}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              href="/app/devocionais"
              className="group rounded-xl border border-border/70 p-4 transition-colors hover:border-forest/25 hover:bg-forest/[0.03]"
            >
              <BookOpen className="h-[18px] w-[18px] text-gold" aria-hidden />
              <p className="mt-3 text-[14px] font-medium text-forest">Biblioteca de devocionais</p>
              <p className="mt-1 text-[12px] leading-snug text-muted-foreground">Releia, favorite e acompanhe o histórico.</p>
            </Link>
            <Link
              href="/app/jornadas"
              className="group rounded-xl border border-border/70 p-4 transition-colors hover:border-forest/25 hover:bg-forest/[0.03]"
            >
              <Sparkles className="h-[18px] w-[18px] text-gold" aria-hidden />
              <p className="mt-3 text-[14px] font-medium text-forest">Começar uma jornada</p>
              <p className="mt-1 text-[12px] leading-snug text-muted-foreground">De 7 a 30 dias, com progresso registrado.</p>
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
