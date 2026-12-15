import { requireAdmin } from '@/lib/auth'
import { listAiUsage } from '@/lib/data/admin'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Uso de IA' }

const FEATURE_LABEL: Record<string, string> = {
  devotional: 'Devocional',
  journey: 'Jornada',
  family_questions: 'Perguntas em família',
  kids: 'Conteúdo infantil',
  reading_plan: 'Plano de leitura',
  age_adaptation: 'Adaptação por idade',
}

export default async function AdminAiPage() {
  await requireAdmin()
  const rows = await listAiUsage(80)

  const totalCost = rows.reduce((sum, r) => sum + Number(r.estimated_cost_usd ?? 0), 0)
  const totalTokens = rows.reduce((sum, r) => sum + Number(r.total_tokens ?? 0), 0)

  return (
    <div>
      <header className="mb-7">
        <h1 className="text-display-sm">Uso de inteligência artificial</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">
          As 80 gerações mais recentes · {totalTokens.toLocaleString('pt-BR')} tokens · US$ {totalCost.toFixed(4)}
        </p>
      </header>

      <div className="overflow-x-auto rounded-2xl border border-border/70 bg-card">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-border/70 text-[12px] uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-6 py-4 font-medium">Funcionalidade</th>
              <th className="px-6 py-4 font-medium">Modelo</th>
              <th className="px-6 py-4 font-medium">Tokens</th>
              <th className="px-6 py-4 font-medium">Custo</th>
              <th className="px-6 py-4 font-medium">Status</th>
              <th className="px-6 py-4 font-medium">Quando</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {rows.map((row) => (
              <tr key={row.id as string} className="transition-colors hover:bg-forest/[0.02]">
                <td className="px-6 py-4 text-forest">{FEATURE_LABEL[row.feature as string] ?? (row.feature as string)}</td>
                <td className="px-6 py-4 text-muted-foreground">{row.model as string}</td>
                <td className="px-6 py-4 text-muted-foreground">{Number(row.total_tokens).toLocaleString('pt-BR')}</td>
                <td className="px-6 py-4 text-muted-foreground">US$ {Number(row.estimated_cost_usd).toFixed(5)}</td>
                <td className="px-6 py-4">
                  <Badge variant={row.status === 'success' ? 'success' : row.status === 'blocked' ? 'gold' : 'muted'}>
                    {row.status === 'success' ? 'Sucesso' : row.status === 'blocked' ? 'Bloqueada' : 'Erro'}
                  </Badge>
                </td>
                <td className="px-6 py-4 text-muted-foreground">
                  {new Date(row.created_at as string).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rows.length === 0 && (
        <p className="mt-6 text-center text-sm text-muted-foreground">Nenhuma geração registrada ainda.</p>
      )}
    </div>
  )
}
