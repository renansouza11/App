import Link from 'next/link'
import { Baby, CalendarHeart, Clock, Lock, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { FamilyMembers } from '@/components/app/family-members'
import { requireOnboarded } from '@/lib/auth'
import { listFamilyActivities, listFamilyMembers, listActivityLog } from '@/lib/data/family'
import { tierAtLeast } from '@/lib/plans'
import type { PlanTier } from '@/types/database'

export const metadata = { title: 'Família' }
export const dynamic = 'force-dynamic'

const KIND_LABEL: Record<string, string> = {
  atividade: 'Atividade',
  desafio: 'Desafio',
  gratidao: 'Gratidão',
  conversa: 'Conversa',
}

export default async function FamiliaPage() {
  const ctx = await requireOnboarded()
  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier
  const hasFamily = tierAtLeast(tier, 'family')

  if (!hasFamily) {
    return (
      <div>
        <header className="mb-8">
          <h1 className="text-display-sm">SELAH Família</h1>
          <p className="mt-2.5 text-[15px] text-muted-foreground">
            Experiências para fazer juntos, não para assistir sozinho.
          </p>
        </header>

        <div className="rounded-2xl border border-gold/25 bg-gold/[0.06] p-8 text-center">
          <Lock className="mx-auto h-6 w-6 text-gold" aria-hidden />
          <h2 className="mt-5 font-serif text-xl text-forest">Disponível no plano Família</h2>
          <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            Devocionais em família e para casais, atividades, desafios semanais, calendário familiar e o SELAH Kids.
          </p>
          <Button asChild size="lg" className="mt-7">
            <Link href="/app/assinatura">Conhecer o plano Família</Link>
          </Button>
        </div>
      </div>
    )
  }

  const familyId = ctx.profile.family_id!
  const [members, activities, log] = await Promise.all([
    listFamilyMembers(familyId),
    listFamilyActivities(),
    listActivityLog(familyId),
  ])

  const isGuardian = members.some(
    (m) => m.profile_id === ctx.userId && (m.role === 'owner' || m.role === 'guardian'),
  )
  const completedIds = new Set(log.filter((l) => l.completed_at).map((l) => l.activity_id))
  const upcoming = log.filter((l) => !l.completed_at && l.scheduled_for)

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-display-sm">{ctx.family?.name ?? 'SELAH Família'}</h1>
        <p className="mt-2.5 text-[15px] text-muted-foreground">
          {members.length} {members.length === 1 ? 'integrante' : 'integrantes'} · {completedIds.size} atividades concluídas
        </p>
      </header>

      {/* Atalho para o Kids */}
      <Link
        href="/app/familia/kids"
        className="group flex items-center justify-between gap-5 rounded-2xl border border-border/70 bg-card p-6 transition-all duration-300 ease-selah hover:border-gold/40 hover:shadow-soft"
      >
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-gold-600" aria-hidden>
            <Baby className="h-5 w-5" />
          </span>
          <div>
            <p className="font-serif text-lg text-forest">SELAH Kids</p>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              Histórias, quizzes e atividades sobre valores cristãos.
            </p>
          </div>
        </div>
        <span className="text-sm text-gold-600">Abrir</span>
      </Link>

      {/* Calendário */}
      {upcoming.length > 0 && (
        <section className="rounded-2xl border border-border/70 bg-card p-6">
          <h2 className="mb-4 font-serif text-base text-forest">Calendário familiar</h2>
          <ul className="space-y-2.5">
            {upcoming.map((item) => {
              const activity = activities.find((a) => a.id === item.activity_id)
              return (
                <li key={item.id} className="flex items-center justify-between gap-4 rounded-xl bg-forest/[0.04] px-4 py-3">
                  <span className="truncate text-sm text-forest">{activity?.title ?? 'Atividade'}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(`${item.scheduled_for}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* Experiências */}
      <section>
        <h2 className="mb-4 font-serif text-base text-forest">Experiências para fazer juntos</h2>
        {activities.length === 0 ? (
          <EmptyState
            icon={<CalendarHeart className="h-5 w-5" />}
            title="Nenhuma atividade publicada"
            description="Novas experiências são adicionadas regularmente."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {activities.map((activity) => (
              <Link
                key={activity.id}
                href={`/app/familia/${activity.slug ?? activity.id}`}
                className="group flex flex-col rounded-2xl border border-border/70 bg-card p-6 transition-all duration-300 ease-selah hover:border-forest/25 hover:shadow-soft"
              >
                <div className="mb-4 flex items-center justify-between gap-2">
                  <Badge variant="muted">{KIND_LABEL[activity.kind] ?? activity.kind}</Badge>
                  {completedIds.has(activity.id) && <Badge variant="success">Concluída</Badge>}
                </div>
                <h3 className="font-serif text-lg leading-snug text-forest">{activity.title}</h3>
                {activity.theme && <p className="mt-1.5 text-[13px] text-gold-600">{activity.theme}</p>}
                <p className="mt-3 line-clamp-2 flex-1 text-[14px] leading-relaxed text-muted-foreground">
                  {activity.description}
                </p>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" /> {activity.duration_minutes} min
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <FamilyMembers members={members} canManage={isGuardian} />

      {!isGuardian && (
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <Users className="h-4 w-4" /> Apenas responsáveis podem gerenciar integrantes e permissões.
        </p>
      )}
    </div>
  )
}
