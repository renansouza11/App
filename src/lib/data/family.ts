import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { FamilyActivity, FamilyActivityLog, FamilyMember, KidsContent } from '@/types/database'

export async function listFamilyMembers(familyId: string): Promise<FamilyMember[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('family_members')
    .select('*')
    .eq('family_id', familyId)
    .order('created_at', { ascending: true })
  return (data ?? []) as FamilyMember[]
}

export async function listFamilyActivities(): Promise<FamilyActivity[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('family_activities')
    .select('*')
    .eq('status', 'published')
    .order('created_at', { ascending: true })
  return (data ?? []) as FamilyActivity[]
}

export async function getFamilyActivityBySlug(slug: string): Promise<FamilyActivity | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('family_activities')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()
  return (data as FamilyActivity) ?? null
}

export async function listActivityLog(familyId: string): Promise<FamilyActivityLog[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('family_activity_log')
    .select('*')
    .eq('family_id', familyId)
    .order('scheduled_for', { ascending: true, nullsFirst: false })
    .limit(50)
  return (data ?? []) as FamilyActivityLog[]
}

export async function listKidsContents(ageRange?: string): Promise<KidsContent[]> {
  const supabase = await createClient()
  let query = supabase.from('kids_contents').select('*').eq('status', 'published')
  if (ageRange) query = query.eq('age_range', ageRange)
  const { data } = await query.order('created_at', { ascending: true })
  return (data ?? []) as KidsContent[]
}

export async function getKidsContentBySlug(slug: string): Promise<KidsContent | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('kids_contents')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()
  return (data as KidsContent) ?? null
}
