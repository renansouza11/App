'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getSessionContext } from '@/lib/auth'
import { AGE_RANGES, EXPERIENCE_MODES, GOALS } from '@/lib/onboarding'

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Informe o seu nome.').max(80),
  reminderEnabled: z.boolean(),
  reminderTime: z.string().regex(/^\d{2}:\d{2}$/).optional().nullable(),
})

export async function updateProfileAction(input: {
  fullName: string
  reminderEnabled: boolean
  reminderTime?: string | null
}): Promise<{ error?: string; success?: string }> {
  const parsed = profileSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.errors[0].message }

  const ctx = await getSessionContext()
  if (!ctx) return { error: 'Sessão expirada.' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: parsed.data.fullName,
      reminder_enabled: parsed.data.reminderEnabled,
      reminder_time: parsed.data.reminderEnabled ? (parsed.data.reminderTime || '07:00') : null,
    })
    .eq('id', ctx.userId)

  if (error) return { error: 'Não foi possível salvar o perfil.' }

  revalidatePath('/app', 'layout')
  return { success: 'Perfil atualizado.' }
}

const prefsSchema = z.object({
  goals: z.array(z.enum(GOALS.map((g) => g.value) as [string, ...string[]])).min(1, 'Escolha pelo menos um objetivo.'),
  dailyMinutes: z.number().int().min(3).max(60),
  experienceMode: z.enum(EXPERIENCE_MODES.map((e) => e.value) as [string, ...string[]]),
  ageRanges: z.array(z.enum(AGE_RANGES.map((a) => a.value) as [string, ...string[]])),
})

export async function updatePreferencesAction(input: {
  goals: string[]
  dailyMinutes: number
  experienceMode: string
  ageRanges: string[]
}): Promise<{ error?: string; success?: string }> {
  const parsed = prefsSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.errors[0].message }

  const ctx = await getSessionContext()
  if (!ctx?.profile.family_id) return { error: 'Sessão expirada.' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('family_preferences')
    .update({
      goals: parsed.data.goals,
      daily_minutes: parsed.data.dailyMinutes,
      experience_mode: parsed.data.experienceMode,
      age_ranges: parsed.data.ageRanges,
    })
    .eq('family_id', ctx.profile.family_id)

  if (error) return { error: 'Não foi possível salvar as preferências.' }

  revalidatePath('/app', 'layout')
  return { success: 'Preferências atualizadas.' }
}
