import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { JourneyProgress, JourneyStep, SpiritualJourney } from '@/types/database'

export async function listJourneys(): Promise<SpiritualJourney[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('spiritual_journeys')
    .select('*')
    .eq('status', 'published')
    .order('sort_order', { ascending: true })
  return (data ?? []) as SpiritualJourney[]
}

export async function getJourneyBySlug(slug: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('spiritual_journeys')
    .select('*, steps:journey_steps(*)')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()

  if (!data) return null
  const journey = data as SpiritualJourney & { steps: JourneyStep[] }
  journey.steps = (journey.steps ?? []).sort((a, b) => a.day_number - b.day_number)
  return journey
}

export async function getJourneyProgress(userId: string, journeyId: string): Promise<JourneyProgress | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('journey_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('journey_id', journeyId)
    .maybeSingle()
  return (data as JourneyProgress) ?? null
}

/** Jornadas em andamento do usuário, com os dados da jornada. */
export async function listActiveJourneys(userId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('journey_progress')
    .select('*, journey:spiritual_journeys(*)')
    .eq('user_id', userId)
    .is('completed_at', null)
    .order('last_activity_at', { ascending: false })
  return (data ?? []) as (JourneyProgress & { journey: SpiritualJourney })[]
}

/** Jornadas levadas até o fim — usado na retrospectiva do diário. */
export async function countCompletedJourneys(userId: string): Promise<number> {
  const supabase = await createClient()
  const { count } = await supabase
    .from('journey_progress')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .not('completed_at', 'is', null)
  return count ?? 0
}

export async function countStartedJourneys(userId: string): Promise<number> {
  const supabase = await createClient()
  const { count } = await supabase
    .from('journey_progress')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
  return count ?? 0
}
