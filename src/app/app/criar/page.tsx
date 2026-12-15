import type { Metadata } from 'next'
import { requireOnboarded } from '@/lib/auth'
import { AiStudio } from '@/components/app/ai-studio'
import { Reveal } from '@/components/motion'
import { isAiConfigured } from '@/lib/ai/gemini'
import { countMonthlyAiUsage } from '@/lib/ai/usage'
import type { PlanTier } from '@/types/database'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Criar com IA' }

export default async function CreatePage() {
  const ctx = await requireOnboarded()
  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier
  const quota = ctx.subscription?.plan?.ai_monthly_quota ?? 0
  const used = await countMonthlyAiUsage(ctx.userId)

  return (
    <div className="space-y-8">
      <Reveal>
        <header className="max-w-2xl">
          <h1 className="text-display-sm">Criar com IA</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            Conteúdo autoral gerado sob medida para o seu momento. As referências bíblicas citadas são verificadas
            automaticamente contra o cânone antes de qualquer coisa aparecer na tela, e o texto dos versículos continua
          vindo do acervo do SELAH — nunca do modelo.
          </p>
        </header>
      </Reveal>

      <AiStudio tier={tier} quota={quota} used={used} configured={isAiConfigured()} />

      <Reveal
        whenVisible
        className="max-w-2xl rounded-3xl bg-surface px-5 py-4 text-[13px] leading-relaxed text-muted-foreground shadow-subtle"
      >
        O que é gerado aqui é material de apoio para a sua leitura e para a conversa em casa. Não é aconselhamento
        pastoral, psicológico ou médico, e não fala em nome de Deus.
      </Reveal>
    </div>
  )
}
