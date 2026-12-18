import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Consultas do painel administrativo.
 *
 * Usam service_role porque agregam dados de todas as famílias — mas SOMENTE
 * depois de requireAdmin() ter validado o usuário.
 *
 * Nenhuma função aqui lê prayer_entries. Por desenho, o painel não acessa
 * registros de oração.
 */

export interface AdminMetrics {
  totalUsers: number
  newUsers30d: number
  activeSubscribers: number
  pendingSubscribers: number
  pastDueSubscribers: number
  canceled30d: number
  mrrCents: number
  byPlan: { planId: string; name: string; count: number; priceCents: number }[]
  aiCalls30d: number
  aiTokens30d: number
  aiCostUsd30d: number
  aiBlocked30d: number
  contentCounts: { devotionals: number; journeys: number; activities: number; kids: number }
}

function daysAgo(n: number) {
  const date = new Date()
  date.setDate(date.getDate() - n)
  return date.toISOString()
}

export async function getAdminMetrics(): Promise<AdminMetrics> {
  const admin = createAdminClient()
  const since30 = daysAgo(30)

  const [
    usersCount,
    newUsers,
    subscriptions,
    plans,
    canceled,
    aiRows,
    devotionals,
    journeys,
    activities,
    kids,
  ] = await Promise.all([
    admin.from('profiles').select('id', { count: 'exact', head: true }),
    admin.from('profiles').select('id', { count: 'exact', head: true }).gte('created_at', since30),
    admin.from('subscriptions').select('plan_id, status'),
    admin.from('plans').select('id, name, price_cents, tier'),
    admin.from('subscriptions').select('id', { count: 'exact', head: true }).eq('status', 'canceled').gte('updated_at', since30),
    admin.from('ai_usage').select('total_tokens, estimated_cost_usd, status').gte('created_at', since30),
    admin.from('devotionals').select('id', { count: 'exact', head: true }),
    admin.from('spiritual_journeys').select('id', { count: 'exact', head: true }),
    admin.from('family_activities').select('id', { count: 'exact', head: true }),
    admin.from('kids_contents').select('id', { count: 'exact', head: true }),
  ])

  const planRows = (plans.data ?? []) as { id: string; name: string; price_cents: number }[]
  const subRows = (subscriptions.data ?? []) as { plan_id: string; status: string }[]
  const priceById = new Map(planRows.map((p) => [p.id, p.price_cents]))

  const active = subRows.filter((s) => s.status === 'active' || s.status === 'trialing')
  const paidActive = active.filter((s) => (priceById.get(s.plan_id) ?? 0) > 0)

  const byPlan = planRows.map((p) => ({
    planId: p.id,
    name: p.name,
    priceCents: p.price_cents,
    count: active.filter((s) => s.plan_id === p.id).length,
  }))

  const mrrCents = paidActive.reduce((sum, s) => sum + (priceById.get(s.plan_id) ?? 0), 0)

  const ai = (aiRows.data ?? []) as { total_tokens: number; estimated_cost_usd: number; status: string }[]

  return {
    totalUsers: usersCount.count ?? 0,
    newUsers30d: newUsers.count ?? 0,
    activeSubscribers: paidActive.length,
    pendingSubscribers: subRows.filter((s) => s.status === 'pending').length,
    pastDueSubscribers: subRows.filter((s) => s.status === 'past_due').length,
    canceled30d: canceled.count ?? 0,
    mrrCents,
    byPlan,
    aiCalls30d: ai.length,
    aiTokens30d: ai.reduce((sum, r) => sum + (r.total_tokens ?? 0), 0),
    aiCostUsd30d: ai.reduce((sum, r) => sum + Number(r.estimated_cost_usd ?? 0), 0),
    aiBlocked30d: ai.filter((r) => r.status === 'blocked').length,
    contentCounts: {
      devotionals: devotionals.count ?? 0,
      journeys: journeys.count ?? 0,
      activities: activities.count ?? 0,
      kids: kids.count ?? 0,
    },
  }
}

export async function listRecentUsers(limit = 25) {
  const admin = createAdminClient()
  const { data } = await admin
    .from('profiles')
    .select('id, full_name, email, created_at, onboarding_completed, family_id')
    .order('created_at', { ascending: false })
    .limit(limit)
  return data ?? []
}

export async function listSubscriptionsWithPlan(limit = 50) {
  const admin = createAdminClient()

  /*
   * O plano é embutido pelo nome da chave estrangeira, porque `subscriptions`
   * referencia `plans` duas vezes (plan_id e pending_plan_id) e um embed
   * ambíguo é recusado.
   *
   * O perfil NÃO pode ser embutido: `subscriptions.user_id` referencia
   * `auth.users`, não `public.profiles`, então não existe relação para o
   * PostgREST seguir. Buscamos os perfis em separado e juntamos aqui — era
   * isso que deixava esta lista sempre vazia, porque o erro do embed era
   * descartado em silêncio.
   */
  const { data, error } = await admin
    .from('subscriptions')
    .select('*, plan:plans!subscriptions_plan_id_fkey(name, price_cents)')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('[admin] falha ao listar assinaturas:', error.message)
    return []
  }

  const rows = data ?? []
  const userIds = [...new Set(rows.map((row) => row.user_id as string).filter(Boolean))]
  if (userIds.length === 0) return rows

  const { data: profiles } = await admin
    .from('profiles')
    .select('id, full_name, email')
    .in('id', userIds)

  const byId = new Map((profiles ?? []).map((p) => [p.id as string, p]))

  return rows.map((row) => ({
    ...row,
    profile: byId.get(row.user_id as string) ?? null,
  }))
}

export async function listAiUsage(limit = 50) {
  const admin = createAdminClient()
  const { data } = await admin
    .from('ai_usage')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  return data ?? []
}

export async function listAllContent() {
  const admin = createAdminClient()
  const [devotionals, journeys, activities, kids] = await Promise.all([
    admin.from('devotionals').select('id, slug, title, audience, status, is_premium, source, publish_on, created_at').order('created_at', { ascending: false }).limit(100),
    admin.from('spiritual_journeys').select('id, slug, title, audience, status, is_premium, duration_days, created_at').order('sort_order').limit(100),
    admin.from('family_activities').select('id, slug, title, kind, status, is_premium, created_at').order('created_at', { ascending: false }).limit(100),
    admin.from('kids_contents').select('id, slug, title, kind, age_range, status, is_premium, created_at').order('created_at', { ascending: false }).limit(100),
  ])
  return {
    devotionals: devotionals.data ?? [],
    journeys: journeys.data ?? [],
    activities: activities.data ?? [],
    kids: kids.data ?? [],
  }
}
