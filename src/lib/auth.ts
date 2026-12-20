import 'server-only'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import type { Family, FamilyPreferences, Plan, Profile, Subscription } from '@/types/database'

export interface SessionContext {
  userId: string
  email: string | null
  profile: Profile
  family: Family | null
  preferences: FamilyPreferences | null
  subscription: (Subscription & { plan: Plan | null }) | null
  isAdmin: boolean
}

/**
 * Carrega o contexto completo da sessão.
 * `cache` evita múltiplas idas ao banco dentro da mesma renderização.
 */
export const getSessionContext = cache(async (): Promise<SessionContext | null> => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const [profileRes, subscriptionRes, adminRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase
      .from('subscriptions')
      /*
       * O nome da chave estrangeira é obrigatório aqui: `subscriptions` tem
       * DUAS referências a `plans` (plan_id e pending_plan_id), e sem
       * desambiguar o PostgREST recusa a consulta com PGRST201 — o que faria
       * todo assinante aparecer como gratuito.
       */
      .select('*, plan:plans!subscriptions_plan_id_fkey(*)')
      /*
       * `canceled` entra na busca de propósito, com uma condição.
       *
       * Cancelar não devolve dinheiro: quem cancela no dia 3 pagou o mês
       * inteiro. A tela de cancelamento promete, com todas as letras, que "seu
       * acesso continua até o fim do período já pago" — e enquanto este filtro
       * era só ('active','trialing','past_due','pending') a promessa era falsa:
       * a linha saía da consulta no instante do cancelamento e o assinante
       * caía para o plano gratuito na mesma hora, tendo pago pelo mês.
       *
       * Tirar acesso já pago porque a pessoa cancelou é cobrar um pedágio pela
       * saída. O projeto proíbe pressionar quem quer cancelar; isto é a mesma
       * coisa, feita pelo banco de dados em vez de por uma mensagem.
       *
       * Então: enquanto o período pago não terminou, a assinatura cancelada
       * continua valendo. Depois disso ela some sozinha, sem rotina de
       * limpeza, porque a condição deixa de ser satisfeita.
       */
      .or(
        `status.in.(active,trialing,past_due,pending),` +
          `and(status.eq.canceled,current_period_end.gt.${new Date().toISOString()})`,
      )
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle(),
  ])

  const profile = profileRes.data as Profile | null
  if (!profile) return null

  let family: Family | null = null
  let preferences: FamilyPreferences | null = null

  if (profile.family_id) {
    const [familyRes, prefsRes] = await Promise.all([
      supabase.from('families').select('*').eq('id', profile.family_id).maybeSingle(),
      supabase.from('family_preferences').select('*').eq('family_id', profile.family_id).maybeSingle(),
    ])
    family = familyRes.data as Family | null
    preferences = prefsRes.data as FamilyPreferences | null
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    profile,
    family,
    preferences,
    subscription: (subscriptionRes.data as SessionContext['subscription']) ?? null,
    isAdmin: Boolean(adminRes.data),
  }
})

/** Exige sessão; redireciona para login caso contrário. */
export async function requireSession(): Promise<SessionContext> {
  const ctx = await getSessionContext()
  if (!ctx) redirect('/entrar')
  return ctx
}

/** Exige sessão e onboarding concluído. */
export async function requireOnboarded(): Promise<SessionContext> {
  const ctx = await requireSession()
  if (!ctx.profile.onboarding_completed) redirect('/onboarding')
  return ctx
}

/** Exige privilégio administrativo. */
export async function requireAdmin(): Promise<SessionContext> {
  const ctx = await requireSession()
  if (!ctx.isAdmin) redirect('/app')
  return ctx
}
