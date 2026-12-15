'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { AGE_RANGES, COMPOSITIONS, EXPERIENCE_MODES, GOALS } from '@/lib/onboarding'

const schema = z.object({
  composition: z.enum(COMPOSITIONS.map((c) => c.value) as [string, ...string[]]),
  hasChildren: z.boolean(),
  ageRanges: z.array(z.enum(AGE_RANGES.map((a) => a.value) as [string, ...string[]])),
  goals: z.array(z.enum(GOALS.map((g) => g.value) as [string, ...string[]])).min(1, 'Escolha pelo menos um objetivo.'),
  dailyMinutes: z.number().int().min(3).max(60),
  experienceMode: z.enum(EXPERIENCE_MODES.map((e) => e.value) as [string, ...string[]]),
  familyName: z.string().trim().max(60).optional(),
})

export type OnboardingPayload = z.input<typeof schema>

export async function completeOnboardingAction(payload: OnboardingPayload): Promise<{ error?: string }> {
  const parsed = schema.safeParse(payload)
  if (!parsed.success) return { error: parsed.error.errors[0].message }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Sessão expirada. Entre novamente.' }

  const { data: profile } = await supabase.from('profiles').select('family_id').eq('id', user.id).maybeSingle()
  if (!profile?.family_id) return { error: 'Não encontramos a sua família. Recarregue a página e tente de novo.' }

  const d = parsed.data

  const { error: prefsError } = await supabase.from('family_preferences').upsert(
    {
      family_id: profile.family_id,
      composition: d.composition,
      has_children: d.hasChildren,
      age_ranges: d.ageRanges,
      goals: d.goals,
      daily_minutes: d.dailyMinutes,
      experience_mode: d.experienceMode,
    },
    { onConflict: 'family_id' },
  )
  if (prefsError) return { error: 'Não foi possível salvar as suas preferências. Tente novamente.' }

  if (d.familyName) {
    await supabase.from('families').update({ name: d.familyName }).eq('id', profile.family_id)
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ onboarding_completed: true })
    .eq('id', user.id)
  if (profileError) return { error: 'Não foi possível concluir o cadastro. Tente novamente.' }

  revalidatePath('/app', 'layout')
  redirect('/app')
}
