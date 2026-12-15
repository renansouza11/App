import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { getSessionContext } from '@/lib/auth'
import { tierAtLeast } from '@/lib/plans'
import { generateStructured, isAiConfigured, DEFAULT_MODEL } from '@/lib/ai/gemini'
import { countMonthlyAiUsage, recordAiUsage } from '@/lib/ai/usage'
import {
  ageAdaptationPrompt,
  devotionalPrompt,
  familyQuestionsPrompt,
  journeyPrompt,
  kidsContentPrompt,
  readingPlanPrompt,
} from '@/lib/ai/prompts'
import type { PlanTier } from '@/types/database'

export const runtime = 'nodejs'
export const maxDuration = 60

const bodySchema = z.discriminatedUnion('feature', [
  z.object({
    feature: z.literal('devotional'),
    theme: z.string().trim().max(80).optional(),
    audience: z.enum(['individual', 'couple', 'family', 'kids']).default('individual'),
    minutes: z.number().int().min(3).max(30).default(8),
  }),
  z.object({
    feature: z.literal('journey'),
    theme: z.string().trim().min(3).max(80),
    days: z.number().int().min(3).max(30).default(7),
    audience: z.enum(['individual', 'couple', 'family', 'kids']).default('individual'),
  }),
  z.object({
    feature: z.literal('family_questions'),
    theme: z.string().trim().min(3).max(80),
  }),
  z.object({
    feature: z.literal('kids'),
    valueTheme: z.string().trim().min(3).max(40),
    ageRange: z.enum(['0-5', '6-9', '10-12', '13-17']).default('6-9'),
  }),
  z.object({
    feature: z.literal('reading_plan'),
    goal: z.string().trim().min(3).max(80),
    days: z.number().int().min(3).max(30).default(14),
  }),
  z.object({
    feature: z.literal('age_adaptation'),
    text: z.string().trim().min(20).max(4000),
    ageRange: z.enum(['0-5', '6-9', '10-12', '13-17']).default('6-9'),
  }),
])

/** Funcionalidades que exigem o plano Premium. */
const PREMIUM_ONLY = new Set(['journey', 'reading_plan'])

export async function POST(request: NextRequest) {
  const ctx = await getSessionContext()
  if (!ctx) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  }

  if (!isAiConfigured()) {
    return NextResponse.json(
      { error: 'A geração por IA ainda não está configurada nesta instalação.', code: 'not_configured' },
      { status: 503 },
    )
  }

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'Corpo da requisição inválido.' }, { status: 400 })
  }

  const parsed = bodySchema.safeParse(payload)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })
  }
  const input = parsed.data

  // ---- Autorização por plano ------------------------------------------------
  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier
  if (!tierAtLeast(tier, 'individual')) {
    return NextResponse.json(
      { error: 'A geração personalizada está disponível nos planos pagos.', code: 'plan_required' },
      { status: 402 },
    )
  }
  if (PREMIUM_ONLY.has(input.feature) && !tierAtLeast(tier, 'premium')) {
    return NextResponse.json(
      { error: 'Esta geração faz parte do plano Premium.', code: 'plan_required' },
      { status: 402 },
    )
  }

  // ---- Cota mensal ----------------------------------------------------------
  const quota = ctx.subscription?.plan?.ai_monthly_quota ?? 0
  const used = await countMonthlyAiUsage(ctx.userId)
  if (used >= quota) {
    return NextResponse.json(
      { error: `Você atingiu o limite de ${quota} gerações deste mês.`, code: 'quota_exceeded', used, quota },
      { status: 429 },
    )
  }

  // ---- Prompt ---------------------------------------------------------------
  const goals = ctx.preferences?.goals ?? []
  const ageRanges = ctx.preferences?.age_ranges ?? []

  let prompt: string
  let maxOutputTokens = 2048

  switch (input.feature) {
    case 'devotional':
      prompt = devotionalPrompt({ theme: input.theme, audience: input.audience, minutes: input.minutes, goals, ageRanges })
      break
    case 'journey':
      prompt = journeyPrompt({ theme: input.theme, days: input.days, audience: input.audience, goals })
      maxOutputTokens = 8192
      break
    case 'family_questions':
      prompt = familyQuestionsPrompt({ theme: input.theme, ageRanges: ageRanges.length ? ageRanges : ['6-9', '18+'] })
      break
    case 'kids':
      prompt = kidsContentPrompt({ valueTheme: input.valueTheme, ageRange: input.ageRange })
      break
    case 'reading_plan':
      prompt = readingPlanPrompt({ goal: input.goal, days: input.days })
      maxOutputTokens = 4096
      break
    case 'age_adaptation':
      prompt = ageAdaptationPrompt({ text: input.text, ageRange: input.ageRange })
      break
  }

  // ---- Geração --------------------------------------------------------------
  const result = await generateStructured<Record<string, unknown>>(prompt, { maxOutputTokens })

  await recordAiUsage({
    userId: ctx.userId,
    familyId: ctx.profile.family_id,
    feature: input.feature,
    model: result.usage.model || DEFAULT_MODEL,
    promptTokens: result.usage.promptTokens,
    completionTokens: result.usage.completionTokens,
    totalTokens: result.usage.totalTokens,
    costUsd: result.usage.costUsd,
    status: result.ok ? 'success' : result.code === 'invalid_reference' ? 'blocked' : 'error',
    errorMessage: result.error,
  })

  if (!result.ok) {
    const status = result.code === 'not_configured' ? 503 : result.code === 'invalid_reference' ? 422 : 502
    return NextResponse.json({ error: result.error, code: result.code }, { status })
  }

  return NextResponse.json({
    data: result.data,
    // O produto sempre identifica o que foi gerado por IA.
    generatedByAi: true,
    disclaimer:
      'Conteúdo autoral gerado com apoio de inteligência artificial e verificado automaticamente. Não substitui aconselhamento pastoral.',
    usage: { used: used + 1, quota },
  })
}
