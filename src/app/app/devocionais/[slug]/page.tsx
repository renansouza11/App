import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { DevotionalReader } from '@/components/app/devotional-reader'
import { requireOnboarded } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getDevotionalBySlug, getDevotionalById, getProgressFor } from '@/lib/data/devotionals'
import { tierAtLeast } from '@/lib/plans'
import { Button } from '@/components/ui/button'
import type { PlanTier } from '@/types/database'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function DevotionalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const ctx = await requireOnboarded()

  const devotional = UUID_RE.test(slug) ? await getDevotionalById(slug) : await getDevotionalBySlug(slug)
  if (!devotional) notFound()

  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier

  // Conteúdo premium exige plano pago — a trava roda no servidor.
  if (devotional.is_premium && !tierAtLeast(tier, 'individual')) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <h1 className="text-display-sm">Conteúdo exclusivo de assinantes</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
          “{devotional.title}” faz parte da biblioteca completa do SELAH.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild><Link href="/app/assinatura">Ver planos</Link></Button>
          <Button asChild variant="ghost"><Link href="/app/devocionais">Voltar</Link></Button>
        </div>
      </div>
    )
  }

  const supabase = await createClient()
  const [progress, favorite] = await Promise.all([
    getProgressFor(ctx.userId, devotional.id),
    supabase
      .from('favorites')
      .select('id')
      .eq('user_id', ctx.userId)
      .eq('content_type', 'devotional')
      .eq('content_id', devotional.id)
      .maybeSingle(),
  ])

  return (
    <div>
      <Link
        href="/app/devocionais"
        className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-forest"
      >
        <ArrowLeft className="h-4 w-4" /> Devocionais
      </Link>

      <DevotionalReader
        devotional={devotional}
        completed={Boolean(progress)}
        initialReflection={progress?.personal_reflection ?? ''}
        initialFavorited={Boolean(favorite.data)}
      />
    </div>
  )
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const devotional = UUID_RE.test(slug) ? await getDevotionalById(slug) : await getDevotionalBySlug(slug)
  return { title: devotional?.title ?? 'Devocional' }
}
