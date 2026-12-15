import { requireAdmin } from '@/lib/auth'
import { listSubscriptionsWithPlan } from '@/lib/data/admin'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Assinaturas' }

const STATUS_LABEL: Record<string, { label: string; variant: 'success' | 'muted' | 'gold' | 'outline' }> = {
  active: { label: 'Ativa', variant: 'success' },
  trialing: { label: 'Teste', variant: 'gold' },
  pending: { label: 'Aguardando', variant: 'outline' },
  past_due: { label: 'Em atraso', variant: 'gold' },
  canceled: { label: 'Cancelada', variant: 'muted' },
  expired: { label: 'Expirada', variant: 'muted' },
}

export default async function AdminSubscriptionsPage() {
  await requireAdmin()
  const rows = await listSubscriptionsWithPlan(80)

  return (
    <div>
      <header className="mb-7">
        <h1 className="text-display-sm">Assinaturas</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">
          O status reflete o que o provedor de pagamentos confirmou via webhook.
        </p>
      </header>

      <div className="overflow-x-auto rounded-2xl border border-border/70 bg-card">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-border/70 text-[12px] uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-6 py-4 font-medium">Assinante</th>
              <th className="px-6 py-4 font-medium">Plano</th>
              <th className="px-6 py-4 font-medium">Valor</th>
              <th className="px-6 py-4 font-medium">Status</th>
              <th className="px-6 py-4 font-medium">Renovação</th>
              <th className="px-6 py-4 font-medium">Criada em</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {rows.map((row) => {
              const profile = row.profile as { full_name?: string; email?: string } | null
              const plan = row.plan as { name?: string; price_cents?: number } | null
              const status = STATUS_LABEL[row.status as string] ?? { label: row.status as string, variant: 'muted' as const }

              return (
                <tr key={row.id as string} className="transition-colors hover:bg-forest/[0.02]">
                  <td className="px-6 py-4">
                    <p className="text-forest">{profile?.full_name || '—'}</p>
                    <p className="text-[12px] text-muted-foreground">{profile?.email || '—'}</p>
                  </td>
                  <td className="px-6 py-4 text-forest">{plan?.name ?? (row.plan_id as string)}</td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {formatCurrency((plan?.price_cents ?? 0) / 100)}
                  </td>
                  <td className="px-6 py-4"><Badge variant={status.variant}>{status.label}</Badge></td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {row.current_period_end
                      ? new Date(row.current_period_end as string).toLocaleDateString('pt-BR')
                      : '—'}
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {new Date(row.created_at as string).toLocaleDateString('pt-BR')}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
