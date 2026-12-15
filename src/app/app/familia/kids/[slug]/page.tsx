import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { KidsQuiz } from '@/components/app/kids-quiz'
import { requireOnboarded } from '@/lib/auth'
import { getKidsContentBySlug } from '@/lib/data/family'
import { tierAtLeast } from '@/lib/plans'
import type { PlanTier } from '@/types/database'

export default async function KidsContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const ctx = await requireOnboarded()
  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier
  if (!tierAtLeast(tier, 'family')) redirect('/app/familia')

  const content = await getKidsContentBySlug(slug)
  if (!content) notFound()

  return (
    <div className="mx-auto max-w-[680px]">
      <Link
        href="/app/familia/kids"
        className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-forest"
      >
        <ArrowLeft className="h-4 w-4" /> SELAH Kids
      </Link>

      <header>
        <div className="flex flex-wrap items-center gap-2">
          {content.value_theme && <Badge variant="gold" className="capitalize">{content.value_theme}</Badge>}
          <Badge variant="muted">{content.age_range} anos</Badge>
        </div>
        <h1 className="mt-4 text-display-md text-balance">{content.title}</h1>
        {content.summary && <p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">{content.summary}</p>}
      </header>

      {content.body && (
        <div className="mt-8 rounded-3xl border border-border/70 bg-paper p-7">
          <p className="whitespace-pre-line text-[18px] leading-[1.8] text-forest/85">{content.body}</p>
          {content.scripture_reference && (
            <p className="mt-6 text-sm text-gold-600">{content.scripture_reference}</p>
          )}
        </div>
      )}

      {content.questions?.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-4 font-serif text-lg text-forest">
            {content.kind === 'quiz' ? 'Vamos responder?' : 'Perguntas sobre a história'}
          </h2>
          <KidsQuiz questions={content.questions} />
        </div>
      )}
    </div>
  )
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const content = await getKidsContentBySlug(slug)
  return { title: content?.title ?? 'SELAH Kids' }
}
