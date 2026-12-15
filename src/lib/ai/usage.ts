import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

/** Registra o consumo. Usa service_role porque ai_usage é somente-leitura para o usuário. */
export async function recordAiUsage(input: {
  userId: string
  familyId: string | null
  feature: string
  model: string
  promptTokens: number
  completionTokens: number
  totalTokens: number
  costUsd: number
  status: 'success' | 'error' | 'blocked'
  errorMessage?: string
}) {
  try {
    const admin = createAdminClient()
    await admin.from('ai_usage').insert({
      user_id: input.userId,
      family_id: input.familyId,
      feature: input.feature,
      model: input.model,
      prompt_tokens: input.promptTokens,
      completion_tokens: input.completionTokens,
      total_tokens: input.totalTokens,
      estimated_cost_usd: input.costUsd,
      status: input.status,
      error_message: input.errorMessage?.slice(0, 500) ?? null,
    })
  } catch {
    // O registro de telemetria nunca deve derrubar a requisição do usuário.
  }
}

/** Gerações bem-sucedidas no mês corrente — base da cota por plano. */
export async function countMonthlyAiUsage(userId: string): Promise<number> {
  const supabase = await createClient()
  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)

  const { count } = await supabase
    .from('ai_usage')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'success')
    .gte('created_at', monthStart.toISOString())

  return count ?? 0
}
