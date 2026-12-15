import { AlertTriangle, Ban, TrendingUp, UserPlus, Users, Wallet } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { getAdminMetrics } from '@/lib/data/admin'
import { formatCurrency } from '@/lib/utils'
import { AnimatedNumber, Reveal, RevealGroup, RevealItem } from '@/components/motion'

export const dynamic = 'force-dynamic'

function Metric({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode
  label: string
  value: string
  hint?: string
}) {
  return (
    <RevealItem className="h-full rounded-3xl bg-card p-6 shadow-subtle">
      <div className="mb-4 text-sun-600" aria-hidden>{icon}</div>
      <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-[1.75rem] leading-none text-ink">{value}</p>
      {hint && <p className="mt-2 text-[12px] text-muted-foreground">{hint}</p>}
    </RevealItem>
  )
}

export default async function AdminOverviewPage() {
  await requireAdmin()
  const m = await getAdminMetrics()

  const conversion = m.totalUsers > 0 ? ((m.activeSubscribers / m.totalUsers) * 100).toFixed(1) : '0.0'

  return (
    <div className="space-y-7">
      <Reveal>
        <header>
          <h1 className="text-display-sm">Visão geral</h1>
          <p className="mt-2 text-[15px] text-muted-foreground">Últimos 30 dias, salvo indicação contrária.</p>
        </header>
      </Reveal>

      <RevealGroup className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <Metric icon={<Users className="h-5 w-5" />} label="Usuários cadastrados" value={String(m.totalUsers)} hint={`${m.newUsers30d} novos em 30 dias`} />
        <Metric icon={<Wallet className="h-5 w-5" />} label="Receita recorrente (MRR)" value={formatCurrency(m.mrrCents / 100)} hint={`${m.activeSubscribers} assinantes pagantes`} />
        <Metric icon={<TrendingUp className="h-5 w-5" />} label="Conversão" value={`${conversion}%`} hint="assinantes pagantes sobre cadastrados" />
        <Metric icon={<UserPlus className="h-5 w-5" />} label="Aguardando pagamento" value={String(m.pendingSubscribers)} hint="cobranças geradas e não confirmadas" />
        <Metric icon={<AlertTriangle className="h-5 w-5" />} label="Em atraso" value={String(m.pastDueSubscribers)} hint="renovações não identificadas" />
        <Metric icon={<Ban className="h-5 w-5" />} label="Cancelamentos" value={String(m.canceled30d)} hint="nos últimos 30 dias" />
      </RevealGroup>

      <div className="grid gap-5 lg:grid-cols-2">
        <Reveal whenVisible className="rounded-3xl bg-card p-6 shadow-subtle">
          <h2 className="mb-5 font-display text-base text-ink">Assinantes por plano</h2>
          <ul className="space-y-3">
            {m.byPlan.map((plan) => {
              const max = Math.max(1, ...m.byPlan.map((p) => p.count))
              return (
                <li key={plan.planId}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="text-ink">{plan.name}</span>
                    <span className="text-muted-foreground">
                      {plan.count} · {formatCurrency((plan.count * plan.priceCents) / 100)}/mês
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-ink/10">
                    <div
                      className="h-full rounded-full bg-sun transition-all duration-700 ease-selah"
                      style={{ width: `${(plan.count / max) * 100}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        </Reveal>

        <Reveal whenVisible delay={0.08} className="rounded-3xl bg-card p-6 shadow-subtle">
          <h2 className="mb-5 font-display text-base text-ink">Inteligência artificial</h2>
          <dl className="grid grid-cols-2 gap-5">
            <div>
              <dt className="text-[12px] text-muted-foreground">Gerações</dt>
              <dd className="mt-1 font-display text-xl text-ink"><AnimatedNumber value={m.aiCalls30d} /></dd>
            </div>
            <div>
              <dt className="text-[12px] text-muted-foreground">Tokens</dt>
              <dd className="mt-1 font-display text-xl text-ink">{m.aiTokens30d.toLocaleString('pt-BR')}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-muted-foreground">Custo estimado</dt>
              <dd className="mt-1 font-display text-xl text-ink">US$ {m.aiCostUsd30d.toFixed(2)}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-muted-foreground">Bloqueadas</dt>
              <dd className="mt-1 font-display text-xl text-ink"><AnimatedNumber value={m.aiBlocked30d} /></dd>
            </div>
          </dl>
          <p className="mt-5 text-[12px] leading-relaxed text-muted-foreground">
            “Bloqueadas” são gerações recusadas pelo verificador de referências bíblicas antes de chegarem ao usuário.
          </p>
        </Reveal>
      </div>

      <Reveal whenVisible className="rounded-3xl bg-card p-6 shadow-subtle">
        <h2 className="mb-5 font-display text-base text-ink">Catálogo</h2>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          <div><p className="font-display text-2xl text-ink">{m.contentCounts.devotionals}</p><p className="mt-1 text-[12px] text-muted-foreground">devocionais</p></div>
          <div><p className="font-display text-2xl text-ink">{m.contentCounts.journeys}</p><p className="mt-1 text-[12px] text-muted-foreground">jornadas</p></div>
          <div><p className="font-display text-2xl text-ink">{m.contentCounts.activities}</p><p className="mt-1 text-[12px] text-muted-foreground">atividades</p></div>
          <div><p className="font-display text-2xl text-ink">{m.contentCounts.kids}</p><p className="mt-1 text-[12px] text-muted-foreground">conteúdos Kids</p></div>
        </div>
      </Reveal>

      <p className="rounded-2xl bg-surface px-5 py-4 text-[13px] leading-relaxed text-muted-foreground shadow-subtle">
        Este painel não acessa os registros do diário de oração. A restrição é aplicada no banco de dados, não apenas
        na interface.
      </p>
    </div>
  )
}
