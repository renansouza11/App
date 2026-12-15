'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getSessionContext } from '@/lib/auth'
import { tierAtLeast } from '@/lib/plans'
import type { PlanTier } from '@/types/database'

const AGE_RANGES = ['0-5', '6-9', '10-12', '13-17', '18+'] as const

const memberSchema = z.object({
  displayName: z.string().trim().min(2, 'Informe um nome ou apelido.').max(40),
  role: z.enum(['guardian', 'member', 'child']),
  ageRange: z.enum(AGE_RANGES),
  kidsAccessEnabled: z.boolean().default(false),
})

export type MemberInput = z.input<typeof memberSchema>

/**
 * Adiciona um integrante ao núcleo familiar.
 * Para crianças, guardamos apenas apelido e faixa etária — nunca data de
 * nascimento, documento ou contato.
 */
export async function addFamilyMemberAction(input: MemberInput): Promise<{ error?: string; success?: string }> {
  const parsed = memberSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.errors[0].message }

  const ctx = await getSessionContext()
  if (!ctx?.profile.family_id) return { error: 'Sessão expirada.' }

  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier
  if (!tierAtLeast(tier, 'family')) {
    return { error: 'A gestão de integrantes faz parte do plano Família.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.from('family_members').insert({
    family_id: ctx.profile.family_id,
    display_name: parsed.data.displayName,
    role: parsed.data.role,
    age_range: parsed.data.ageRange,
    kids_access_enabled: parsed.data.role === 'child' ? parsed.data.kidsAccessEnabled : false,
  })

  // RLS recusa quem não é responsável — a mensagem evita vazar detalhes técnicos.
  if (error) return { error: 'Não foi possível adicionar o integrante. Apenas responsáveis podem fazer isso.' }

  revalidatePath('/app/familia')
  return { success: 'Integrante adicionado.' }
}

export async function updateMemberAccessAction(input: {
  memberId: string
  kidsAccessEnabled: boolean
}): Promise<{ error?: string; success?: string }> {
  const ctx = await getSessionContext()
  if (!ctx?.profile.family_id) return { error: 'Sessão expirada.' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('family_members')
    .update({ kids_access_enabled: input.kidsAccessEnabled })
    .eq('id', input.memberId)
    .eq('family_id', ctx.profile.family_id)

  if (error) return { error: 'Não foi possível atualizar as permissões.' }

  revalidatePath('/app/familia')
  return { success: 'Permissões atualizadas.' }
}

export async function removeFamilyMemberAction(input: { memberId: string }): Promise<{ error?: string; success?: string }> {
  const ctx = await getSessionContext()
  if (!ctx?.profile.family_id) return { error: 'Sessão expirada.' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('family_members')
    .delete()
    .eq('id', input.memberId)
    .eq('family_id', ctx.profile.family_id)
    .neq('role', 'owner')

  if (error) return { error: 'Não foi possível remover o integrante.' }

  revalidatePath('/app/familia')
  return { success: 'Integrante removido.' }
}

const scheduleSchema = z.object({
  activityId: z.string().uuid(),
  scheduledFor: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida.'),
})

export async function scheduleActivityAction(input: {
  activityId: string
  scheduledFor: string
}): Promise<{ error?: string; success?: string }> {
  const parsed = scheduleSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.errors[0].message }

  const ctx = await getSessionContext()
  if (!ctx?.profile.family_id) return { error: 'Sessão expirada.' }

  const supabase = await createClient()
  const { error } = await supabase.from('family_activity_log').insert({
    family_id: ctx.profile.family_id,
    activity_id: parsed.data.activityId,
    scheduled_for: parsed.data.scheduledFor,
  })

  if (error) return { error: 'Não foi possível agendar a atividade.' }

  revalidatePath('/app/familia')
  return { success: 'Atividade agendada.' }
}

export async function completeActivityAction(input: {
  logId?: string
  activityId: string
  note?: string
}): Promise<{ error?: string; success?: string }> {
  const ctx = await getSessionContext()
  if (!ctx?.profile.family_id) return { error: 'Sessão expirada.' }

  const supabase = await createClient()
  const payload = {
    family_id: ctx.profile.family_id,
    activity_id: input.activityId,
    completed_by: ctx.userId,
    completed_at: new Date().toISOString(),
    note: input.note?.trim().slice(0, 1000) || null,
  }

  const { error } = input.logId
    ? await supabase.from('family_activity_log').update(payload).eq('id', input.logId).eq('family_id', ctx.profile.family_id)
    : await supabase.from('family_activity_log').insert(payload)

  if (error) return { error: 'Não foi possível registrar a conclusão.' }

  revalidatePath('/app/familia')
  return { success: 'Atividade registrada.' }
}
