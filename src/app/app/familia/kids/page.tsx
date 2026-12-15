import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, Baby, BookOpen, HelpCircle, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Pressable, Reveal, RevealGroup, RevealItem } from '@/components/motion'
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
        className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Família
      </Link>

      <Reveal>
        <header className="mb-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sun-100 text-sun-600" aria-hidden>
              <Baby className="h-5 w-5" />
            </span>
            <h1 className="text-display-sm">SELAH Kids</h1>
          </div>
          <p className="mt-3 text-[15px] text-muted-foreground">
            Histórias, quizzes e atividades sobre valores cristãos. Sem chat aberto, sem publicidade e sem coleta de
            dados das crianças.
          </p>
        </header>
      </Reveal>

      {kids.length > 0 && (
        <Reveal delay={0.06} className="mb-7 rounded-3xl bg-card p-5 shadow-subtle">
          <p className="text-[13px] text-muted-foreground">
            {enabledKids.length > 0 ? (
              <>Acesso liberado para {enabledKids.map((k) => k.display_name).join(', ')}.</>
            ) : (
              <>Nenhuma criança com acesso liberado. Ative na seção de integrantes.</>
            )}{' '}
            <Link href="/app/familia" className="underline underline-offset-4 hover:text-ink">
              Gerenciar
            </Link>
          </p>
        </Reveal>
      )}

      {contents.length === 0 ? (
        <EmptyState icon={<Baby className="h-5 w-5" />} title="Nenhum conteúdo publicado" description="Em breve." />
      ) : (
        <RevealGroup className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {contents.map((content) => (
            <RevealItem key={content.id}>
              <Pressable className="h-full">
                <Link
                  href={`/app/familia/kids/${content.slug ?? content.id}`}
                  className="group flex h-full flex-col rounded-3xl bg-card p-6 shadow-subtle transition-shadow duration-300 ease-selah hover:shadow-soft"
                >
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <Badge variant="gold">
                      {KIND_ICON[content.kind]} {KIND_LABEL[content.kind] ?? content.kind}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground">{content.age_range} anos</span>
                  </div>
                  <h2 className="font-display text-xl leading-snug text-ink">{content.title}</h2>
                  {content.value_theme && (
                    <p className="mt-1.5 text-[13px] capitalize text-sun-600">{content.value_theme}</p>
                  )}
                  <p className="mt-3 line-clamp-2 flex-1 text-[14px] leading-relaxed text-muted-foreground">
                    {content.summary}
                  </p>
                </Link>
              </Pressable>
            </RevealItem>
          ))}
        </RevealGroup>
      )}
    </div>
  )
}
