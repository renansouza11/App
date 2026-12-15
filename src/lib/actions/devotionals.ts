'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { FREE_LIMITS, tierAtLeast } from '@/lib/plans'
import { getSessionContext } from '@/lib/auth'
import { countDevotionalsThisWeek } from '@/lib/data/devotionals'
import { toDateKey } from '@/lib/utils'
import type { PlanTier } from '@/types/database'

const completeSchema = z.object({
  devotionalId: z.string().uuid(),
  personalReflection: z.string().trim().max(4000).optional(),
})

export async function completeDevotionalAction(input: {
  devotionalId: string
  personalReflection?: string
}): Promise<{ error?: string; success?: string }> {
  const parsed = completeSchema.safeParse(input)
  if (!parsed.success) return { error: 'Dados inválidos.' }

  const ctx = await getSessionContext()
  if (!ctx) return { error: 'Sessão expirada. Entre novamente.' }

  const supabase = await createClient()
  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier

  // Limite do plano gratuito — verificado no servidor, não na interface.
  if (!tierAtLeast(tier, 'individual')) {
    const { data: existing } = await supabase
      .from('devotional_progress')
      .select('id')
      .eq('user_id', ctx.userId)
      .eq('devotional_id', parsed.data.devotionalId)
      .maybeSingle()

    if (!existing) {
      const weekCount = await countDevotionalsThisWeek(ctx.userId)
      if (weekCount >= FREE_LIMITS.devotionalsPerWeek) {
        return {
          error: `O plano gratuito inclui ${FREE_LIMITS.devotionalsPerWeek} devocionais por semana. Assine para continuar sem limite.`,
        }
      }
    }
  }

  const { error } = await supabase.from('devotional_progress').upsert(
    {
      user_id: ctx.userId,
      family_id: ctx.profile.family_id,
      devotional_id: parsed.data.devotionalId,
      personal_reflection: parsed.data.personalReflection || null,
      completed_at: new Date().toISOString(),
      completed_on: toDateKey(),
    },
    { onConflict: 'user_id,devotional_id' },
  )

  if (error) return { error: 'Não foi possível salvar. Tente novamente.' }

  revalidatePath('/app')
  revalidatePath('/app/devocionais')
  return { success: 'Devocional concluído.' }
}

export async function saveReflectionAction(input: {
  devotionalId: string
  personalReflection: string
}): Promise<{ error?: string; success?: string }> {
  const ctx = await getSessionContext()
  if (!ctx) return { error: 'Sessão expirada.' }

  const text = input.personalReflection.trim().slice(0, 4000)
  const supabase = await createClient()

  const { error } = await supabase
    .from('devotional_progress')
    .update({ personal_reflection: text || null })
    .eq('user_id', ctx.userId)
    .eq('devotional_id', input.devotionalId)

  if (error) return { error: 'Não foi possível salvar a reflexão.' }
  revalidatePath(`/app/devocionais`)
  return { success: 'Reflexão salva.' }
}

export async function toggleFavoriteAction(input: {
  contentType: 'devotional' | 'journey' | 'activity' | 'reading_plan' | 'kids'
  contentId: string
}): Promise<{ error?: string; favorited?: boolean }> {
  const ctx = await getSessionContext()
  if (!ctx) return { error: 'Sessão expirada.' }

  const supabase = await createClient()
  const { data: existing } = await supabase
    .from('favorites')
    .select('id')
    .eq('user_id', ctx.userId)
    .eq('content_type', input.contentType)
    .eq('content_id', input.contentId)
    .maybeSingle()

  if (existing) {
    await supabase.from('favorites').delete().eq('id', existing.id)
    revalidatePath('/app/devocionais')
    return { favorited: false }
  }

  const { error } = await supabase.from('favorites').insert({
    user_id: ctx.userId,
    content_type: input.contentType,
    content_id: input.contentId,
  })
  if (error) return { error: 'Não foi possível favoritar.' }

  revalidatePath('/app/devocionais')
  return { favorited: true }
}
