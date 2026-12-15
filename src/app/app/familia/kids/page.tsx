import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, Baby, BookOpen, HelpCircle, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { requireOnboarded } from '@/lib/auth'
import { listKidsContents, listFamilyMembers } from '@/lib/data/family'
import { tierAtLeast } from '@/lib/plans'
import type { PlanTier } from '@/types/database'

export const metadata = { title: 'SELAH Kids' }
export const dynamic = 'force-dynamic'

const KIND_ICON: Record<string, React.ReactNode> = {
  historia: <BookOpen className="h-4 w-4" />,
  quiz: <HelpCircle className="h-4 w-4" />,
  atividade: <Sparkles className="h-4 w-4" />,
  desafio: <Sparkles className="h-4 w-4" />,
}

const KIND_LABEL: Record<string, string> = {
  historia: 'História',
  quiz: 'Quiz',
  atividade: 'Atividade',
  desafio: 'Desafio',
}

export default async function KidsPage() {
  const ctx = await requireOnboarded()
  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier
  if (!tierAtLeast(tier, 'family')) redirect('/app/familia')

  const [contents, members] = await Promise.all([
    listKidsContents(),
    listFamilyMembers(ctx.profile.family_id!),
  ])

  const kids = members.filter((m) => m.role === 'child')
  const enabledKids = kids.filter((m) => m.kids_access_enabled)

  return (
    <div>
      <Link
        href="/app/familia"
        className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-forest"
      >
        <ArrowLeft className="h-4 w-4" /> Família
      </Link>

      <header className="mb-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold/15 text-gold-600" aria-hidden>
            <Baby className="h-5 w-5" />
          </span>
          <h1 className="text-display-sm">SELAH Kids</h1>
        </div>
        <p className="mt-3 text-[15px] text-muted-foreground">
          Histórias, quizzes e atividades sobre valores cristãos. Sem chat aberto, sem publicidade e sem coleta de
          dados das crianças.
        </p>
      </header>

      {kids.length > 0 && (
        <div className="mb-7 rounded-2xl border border-border/70 bg-card p-5">
          <p className="text-[13px] text-muted-foreground">
            {enabledKids.length > 0 ? (
              <>Acesso liberado para {enabledKids.map((k) => k.display_name).join(', ')}.</>
            ) : (
              <>Nenhuma criança com acesso liberado. Ative na seção de integrantes.</>
            )}{' '}
            <Link href="/app/familia" className="underline underline-offset-4 hover:text-forest">
              Gerenciar
            </Link>
          </p>
        </div>
      )}

      {contents.length === 0 ? (
        <EmptyState icon={<Baby className="h-5 w-5" />} title="Nenhum conteúdo publicado" description="Em breve." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {contents.map((content) => (
            <Link
              key={content.id}
              href={`/app/familia/kids/${content.slug ?? content.id}`}
              className="group flex flex-col rounded-3xl border border-border/70 bg-card p-6 transition-all duration-300 ease-selah hover:border-gold/40 hover:shadow-soft"
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <Badge variant="gold">
                  {KIND_ICON[content.kind]} {KIND_LABEL[content.kind] ?? content.kind}
                </Badge>
                <span className="text-[11px] text-muted-foreground">{content.age_range} anos</span>
              </div>
              <h2 className="font-serif text-xl leading-snug text-forest">{content.title}</h2>
              {content.value_theme && (
                <p className="mt-1.5 text-[13px] capitalize text-gold-600">{content.value_theme}</p>
              )}
              <p className="mt-3 line-clamp-2 flex-1 text-[14px] leading-relaxed text-muted-foreground">
                {content.summary}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
