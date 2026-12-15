import Link from 'next/link'
import { BookOpen, Check, Clock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { requireOnboarded } from '@/lib/auth'
import { listDevotionals, listCompletedProgress } from '@/lib/data/devotionals'
import { tierAtLeast } from '@/lib/plans'
import type { Devotional, PlanTier } from '@/types/database'

export const metadata = { title: 'Devocionais' }
export const dynamic = 'force-dynamic'

const AUDIENCE_LABEL: Record<string, string> = {
  individual: 'Individual',
  couple: 'Casal',
  family: 'Família',
  kids: 'Crianças',
}

function DevotionalCard({
  devotional,
  completed,
  locked,
}: {
  devotional: Devotional
  completed?: boolean
  locked?: boolean
}) {
  return (
    <Link
      href={`/app/devocionais/${devotional.slug ?? devotional.id}`}
      className="group flex flex-col rounded-2xl border border-border/70 bg-card p-6 transition-all duration-300 ease-selah hover:border-forest/25 hover:shadow-soft"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <Badge variant="muted">{AUDIENCE_LABEL[devotional.audience]}</Badge>
        {completed && (
          <span className="inline-flex items-center gap-1 text-[11px] text-gold-600">
            <Check className="h-3 w-3" /> Concluído
          </span>
        )}
        {locked && !completed && <Badge variant="gold">Assinantes</Badge>}
      </div>

      <h3 className="font-serif text-lg leading-snug text-forest transition-colors group-hover:text-forest-500">
        {devotional.title}
      </h3>
      {devotional.theme && <p className="mt-1.5 text-[13px] text-gold-600">{devotional.theme}</p>}

      <p className="mt-3 line-clamp-2 flex-1 text-[14px] leading-relaxed text-muted-foreground">
        {devotional.context || devotional.reflection}
      </p>

      <div className="mt-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span>{devotional.scripture_reference}</span>
        <span aria-hidden>·</span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" /> {devotional.reading_minutes} min
        </span>
      </div>
    </Link>
  )
}

export default async function DevotionaisPage() {
  const ctx = await requireOnboarded()
  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier
  const hasPaid = tierAtLeast(tier, 'individual')

  const [all, completedRows] = await Promise.all([listDevotionals({}), listCompletedProgress(ctx.userId)])
  const completedIds = new Set(completedRows.map((r) => r.devotional_id as string))

  const byAudience = (audience: string) => all.filter((d) => d.audience === audience)

  return (
    <div>
      <header className="mb-8">
        <h1 className="text-display-sm">Devocionais</h1>
        <p className="mt-2.5 text-[15px] text-muted-foreground">
          {all.length} {all.length === 1 ? 'devocional disponível' : 'devocionais disponíveis'} · {completedIds.size} concluídos
        </p>
      </header>

      <Tabs defaultValue="todos">
        <TabsList className="flex-wrap">
          <TabsTrigger value="todos">Todos</TabsTrigger>
          <TabsTrigger value="individual">Individual</TabsTrigger>
          <TabsTrigger value="couple">Casal</TabsTrigger>
          <TabsTrigger value="family">Família</TabsTrigger>
          <TabsTrigger value="kids">Crianças</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
        </TabsList>

        {['todos', 'individual', 'couple', 'family', 'kids'].map((key) => {
          const items = key === 'todos' ? all : byAudience(key)
          return (
            <TabsContent key={key} value={key}>
              {items.length === 0 ? (
                <EmptyState
                  icon={<BookOpen className="h-5 w-5" />}
                  title="Nenhum devocional nesta categoria"
                  description="Novos conteúdos são publicados regularmente."
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {items.map((d) => (
                    <DevotionalCard
                      key={d.id}
                      devotional={d}
                      completed={completedIds.has(d.id)}
                      locked={d.is_premium && !hasPaid}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          )
        })}

        <TabsContent value="historico">
          {completedRows.length === 0 ? (
            <EmptyState
              icon={<Check className="h-5 w-5" />}
              title="Seu histórico está vazio"
              description="Os devocionais concluídos aparecem aqui, com a data e a sua reflexão."
            />
          ) : (
            <ul className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-card">
              {completedRows.map((row) => {
                const d = row.devotional as { slug: string | null; title: string; scripture_reference: string } | null
                if (!d) return null
                return (
                  <li key={row.id as string}>
                    <Link
                      href={`/app/devocionais/${d.slug ?? row.devotional_id}`}
                      className="flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-forest/[0.03]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-serif text-[15px] text-forest">{d.title}</p>
                        <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{d.scripture_reference}</p>
                      </div>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {new Date(row.completed_at as string).toLocaleDateString('pt-BR')}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
