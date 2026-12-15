'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getSessionContext } from '@/lib/auth'
import { countStartedJourneys } from '@/lib/data/journeys'
import { FREE_LIMITS, tierAtLeast } from '@/lib/plans'
import type { PlanTier } from '@/types/database'

const startSchema = z.object({ journeyId: z.string().uuid() })
const stepSchema = z.object({
  journeyId: z.string().uuid(),
  day: z.number().int().min(1).max(365),
  note: z.string().trim().max(2000).optional(),
})

export async function startJourneyAction(input: { journeyId: string }): Promise<{ error?: string; success?: string }> {
  const parsed = startSchema.safeParse(input)
  if (!parsed.success) return { error: 'Dados inválidos.' }

  const ctx = await getSessionContext()
  if (!ctx) return { error: 'Sessão expirada.' }

  const supabase = await createClient()
  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier

  const { data: journey } = await supabase
    .from('spiritual_journeys')
    .select('id, is_premium, title')
    .eq('id', parsed.data.journeyId)
    .eq('status', 'published')
    .maybeSingle()

  if (!journey) return { error: 'Jornada não encontrada.' }

  if (journey.is_premium && !tierAtLeast(tier, 'individual')) {
    return { error: 'Esta jornada faz parte dos planos pagos.' }
  }

  // Plano gratuito: apenas uma jornada demonstrativa.
  if (!tierAtLeast(tier, 'individual')) {
    const started = await countStartedJourneys(ctx.userId)
    const { data: existing } = await supabase
      .from('journey_progress')
      .select('id')
      .eq('user_id', ctx.userId)
      .eq('journey_id', parsed.data.journeyId)
      .maybeSingle()

    if (!existing && started >= FREE_LIMITS.journeys) {
      return { error: 'O plano gratuito inclui uma jornada. Assine para liberar todas.' }
    }
  }

  const { error } = await supabase.from('journey_progress').upsert(
    {
      user_id: ctx.userId,
      family_id: ctx.profile.family_id,
      journey_id: parsed.data.journeyId,
      current_day: 1,
      last_activity_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,journey_id', ignoreDuplicates: true },
  )
  if (error) return { error: 'Não foi possível iniciar a jornada.' }

  revalidatePath('/app')
  revalidatePath('/app/jornadas')
  return { success: 'Jornada iniciada.' }
}

export async function completeStepAction(input: {
  journeyId: string
  day: number
  note?: string
}): Promise<{ error?: string; success?: string; completed?: boolean }> {
  const parsed = stepSchema.safeParse(input)
  if (!parsed.success) return { error: 'Dados inválidos.' }

  const ctx = await getSessionContext()
  if (!ctx) return { error: 'Sessão expirada.' }

  const supabase = await createClient()

  const [{ data: progress }, { data: journey }] = await Promise.all([
    supabase
      .from('journey_progress')
      .select('*')
      .eq('user_id', ctx.userId)
      .eq('journey_id', parsed.data.journeyId)
      .maybeSingle(),
    supabase.from('spiritual_journeys').select('duration_days').eq('id', parsed.data.journeyId).maybeSingle(),
  ])

  if (!progress) return { error: 'Inicie a jornada antes de concluir uma etapa.' }
  if (!journey) return { error: 'Jornada não encontrada.' }

  const completedDays: number[] = Array.from(new Set([...(progress.completed_days ?? []), parsed.data.day])).sort(
    (a, b) => a - b,
  )
  const isFinished = completedDays.length >= journey.duration_days
  const notes = { ...(progress.notes ?? {}) } as Record<string, string>
  if (parsed.data.note) notes[String(parsed.data.day)] = parsed.data.note

  const { error } = await supabase
    .from('journey_progress')
    .update({
      completed_days: completedDays,
      current_day: Math.min(parsed.data.day + 1, journey.duration_days),
      last_activity_at: new Date().toISOString(),
      completed_at: isFinished ? new Date().toISOString() : null,
      notes,
    })
    .eq('id', progress.id)

  if (error) return { error: 'Não foi possível registrar o progresso.' }

  revalidatePath('/app')
  revalidatePath('/app/jornadas')
  return { success: isFinished ? 'Jornada concluída.' : 'Etapa concluída.', completed: isFinished }
}
