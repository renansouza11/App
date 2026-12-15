import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { PrayerCategory, PrayerEntry } from '@/types/database'
import { CATEGORY_LABEL, PRAYER_CATEGORIES } from '@/lib/prayer-categories'

export { CATEGORY_LABEL, PRAYER_CATEGORIES }


export async function listPrayerEntries(userId: string): Promise<PrayerEntry[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('prayer_entries')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  return (data ?? []) as PrayerEntry[]
}

export async function countPrayerEntries(userId: string): Promise<number> {
  const supabase = await createClient()
  const { count } = await supabase
    .from('prayer_entries')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
  return count ?? 0
}

export interface PrayerSummary {
  total: number
  answered: number
  thisMonth: number
  byCategory: { category: PrayerCategory; count: number }[]
}

export function summarize(entries: PrayerEntry[]): PrayerSummary {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  const byCategory = PRAYER_CATEGORIES.map((c) => ({
    category: c.value,
    count: entries.filter((e) => e.category === c.value).length,
  })).filter((c) => c.count > 0)

  return {
    total: entries.length,
    answered: entries.filter((e) => e.is_answered).length,
    thisMonth: entries.filter((e) => new Date(e.created_at) >= monthStart).length,
    byCategory,
  }
}
