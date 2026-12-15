'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getSessionContext } from '@/lib/auth'
import { countPrayerEntries } from '@/lib/data/prayers'
import { FREE_LIMITS, tierAtLeast } from '@/lib/plans'
import type { PlanTier } from '@/types/database'

const CATEGORIES = ['familia', 'saude', 'trabalho', 'relacionamentos', 'vida_espiritual', 'outros'] as const

const createSchema = z.object({
  kind: z.enum(['pedido', 'gratidao']),
  category: z.enum(CATEGORIES),
  title: z.string().trim().min(2, 'Escreva um título.').max(160),
  body: z.string().trim().max(4000).optional(),
  visibility: z.enum(['private', 'family']).default('private'),
})

export type PrayerInput = z.input<typeof createSchema>

export async function createPrayerAction(input: PrayerInput): Promise<{ error?: string; success?: string }> {
  const parsed = createSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.errors[0].message }

  const ctx = await getSessionContext()
  if (!ctx) return { error: 'Sessão expirada.' }

  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier
  if (!tierAtLeast(tier, 'individual')) {
    const total = await countPrayerEntries(ctx.userId)
    if (total >= FREE_LIMITS.prayerEntries) {
      return { error: `O plano gratuito guarda até ${FREE_LIMITS.prayerEntries} registros. Assine para continuar.` }
    }
  }

  const supabase = await createClient()
  const { error } = await supabase.from('prayer_entries').insert({
    user_id: ctx.userId,
    family_id: ctx.profile.family_id,
    kind: parsed.data.kind,
    category: parsed.data.category,
    title: parsed.data.title,
    body: parsed.data.body || null,
    visibility: parsed.data.visibility,
  })

  if (error) return { error: 'Não foi possível salvar o registro.' }

  revalidatePath('/app/oracao')
  revalidatePath('/app')
  return { success: 'Registro salvo.' }
}

export async function toggleAnsweredAction(input: {
  id: string
  answered: boolean
  answerNote?: string
}): Promise<{ error?: string; success?: string }> {
  const ctx = await getSessionContext()
  if (!ctx) return { error: 'Sessão expirada.' }

  const supabase = await createClient()
  // A política RLS já restringe ao autor; o filtro por user_id é defesa em profundidade.
  const { error } = await supabase
    .from('prayer_entries')
    .update({
      is_answered: input.answered,
      answered_at: input.answered ? new Date().toISOString() : null,
      answer_note: input.answered ? (input.answerNote?.trim().slice(0, 2000) || null) : null,
    })
    .eq('id', input.id)
    .eq('user_id', ctx.userId)

  if (error) return { error: 'Não foi possível atualizar o registro.' }

  revalidatePath('/app/oracao')
  revalidatePath('/app')
  return { success: input.answered ? 'Marcado como respondido.' : 'Marcação removida.' }
}

export async function deletePrayerAction(input: { id: string }): Promise<{ error?: string; success?: string }> {
  const ctx = await getSessionContext()
  if (!ctx) return { error: 'Sessão expirada.' }

  const supabase = await createClient()
  const { error } = await supabase.from('prayer_entries').delete().eq('id', input.id).eq('user_id', ctx.userId)
  if (error) return { error: 'Não foi possível excluir o registro.' }

  revalidatePath('/app/oracao')
  return { success: 'Registro excluído.' }
}
