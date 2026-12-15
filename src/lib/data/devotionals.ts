import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { toDateKey } from '@/lib/utils'
import type { Devotional, DevotionalAudience, DevotionalProgress } from '@/types/database'

/**
 * Devocional do dia.
 * Estratégia: primeiro um devocional publicado explicitamente para hoje.
 * Sem ele, escolhe determinísticamente a partir da data — todo mundo recebe
 * o mesmo conteúdo no mesmo dia, e o mesmo conteúdo ao recarregar a página.
 */
export async function getTodayDevotional(audience: DevotionalAudience = 'individual'): Promise<Devotional | null> {
  const supabase = await createClient()
  const today = toDateKey()

  const { data: scheduled } = await supabase
    .from('devotionals')
    .select('*')
    .eq('status', 'published')
    .eq('audience', audience)
    .eq('publish_on', today)
    .limit(1)
    .maybeSingle()

  if (scheduled) return scheduled as Devotional

  const { data: pool } = await supabase
    .from('devotionals')
    .select('*')
    .eq('status', 'published')
    .eq('audience', audience)
    .order('created_at', { ascending: true })

  if (!pool?.length) return null

  // Dias desde a época → índice estável no catálogo.
  const dayIndex = Math.floor(new Date(today).getTime() / 86_400_000)
  return pool[dayIndex % pool.length] as Devotional
}

export async function getDevotionalBySlug(slug: string): Promise<Devotional | null> {
  const supabase = await createClient()
  const { data } = await supabase.from('devotionals').select('*').eq('slug', slug).eq('status', 'published').maybeSingle()
  return (data as Devotional) ?? null
}

export async function getDevotionalById(id: string): Promise<Devotional | null> {
  const supabase = await createClient()
  const { data } = await supabase.from('devotionals').select('*').eq('id', id).eq('status', 'published').maybeSingle()
  return (data as Devotional) ?? null
}

export async function listDevotionals(options: { audience?: DevotionalAudience; limit?: number } = {}) {
  const supabase = await createClient()
  let query = supabase
    .from('devotionals')
    .select('*')
    .eq('status', 'published')
    .order('publish_on', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })

  if (options.audience) query = query.eq('audience', options.audience)
  if (options.limit) query = query.limit(options.limit)

  const { data } = await query
  return (data ?? []) as Devotional[]
}

export async function getProgressFor(userId: string, devotionalId: string): Promise<DevotionalProgress | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('devotional_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('devotional_id', devotionalId)
    .maybeSingle()
  return (data as DevotionalProgress) ?? null
}

export async function listCompletedProgress(userId: string, limit = 60) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('devotional_progress')
    .select('*, devotional:devotionals(id, slug, title, theme, scripture_reference, audience, reading_minutes)')
    .eq('user_id', userId)
    .order('completed_at', { ascending: false })
    .limit(limit)
  return data ?? []
}

/** Conclusões dos últimos 7 dias, para a faixa da semana. */
export async function getWeekActivity(userId: string): Promise<string[]> {
  const supabase = await createClient()
  const since = new Date()
  since.setDate(since.getDate() - 6)

  const { data } = await supabase
    .from('devotional_progress')
    .select('completed_on')
    .eq('user_id', userId)
    .gte('completed_on', toDateKey(since))

  return (data ?? []).map((r: { completed_on: string }) => r.completed_on)
}

/** Sequência de dias consecutivos concluídos (termina hoje ou ontem). */
export async function getStreak(userId: string): Promise<number> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('devotional_progress')
    .select('completed_on')
    .eq('user_id', userId)
    .order('completed_on', { ascending: false })
    .limit(400)

  const days = Array.from(new Set((data ?? []).map((r: { completed_on: string }) => r.completed_on)))
  if (!days.length) return 0

  const today = toDateKey()
  const yesterday = toDateKey(new Date(Date.now() - 86_400_000))
  if (days[0] !== today && days[0] !== yesterday) return 0

  let streak = 1
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1])
    const expected = toDateKey(new Date(prev.getTime() - 86_400_000))
    if (days[i] === expected) streak++
    else break
  }
  return streak
}

/** Conclusões na semana corrente — usado para o limite do plano gratuito. */
export async function countDevotionalsThisWeek(userId: string): Promise<number> {
  const supabase = await createClient()
  const monday = new Date()
  const offset = (monday.getDay() + 6) % 7
  monday.setDate(monday.getDate() - offset)

  const { count } = await supabase
    .from('devotional_progress')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('completed_on', toDateKey(monday))

  return count ?? 0
}
