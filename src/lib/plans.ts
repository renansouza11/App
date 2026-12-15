import type { PlanTier } from '@/types/database'

export const TIER_RANK: Record<PlanTier, number> = { free: 0, individual: 1, family: 2, premium: 3 }

/** O tier atende ao mínimo exigido? */
export function tierAtLeast(current: PlanTier | undefined | null, required: PlanTier) {
  return TIER_RANK[current ?? 'free'] >= TIER_RANK[required]
}

/** Limites do plano gratuito — aplicados no servidor, nunca só na interface. */
export const FREE_LIMITS = {
  devotionalsPerWeek: 3,
  prayerEntries: 10,
  journeys: 1,
}

export interface PlanCapabilities {
  tier: PlanTier
  canAccessPremiumContent: boolean
  canAccessFamily: boolean
  canAccessKids: boolean
  canUseAi: boolean
  canUsePersonalizedAi: boolean
  aiMonthlyQuota: number
}

export function capabilitiesFor(tier: PlanTier, aiMonthlyQuota: number): PlanCapabilities {
  return {
    tier,
    canAccessPremiumContent: tierAtLeast(tier, 'individual'),
    canAccessFamily: tierAtLeast(tier, 'family'),
    canAccessKids: tierAtLeast(tier, 'family'),
    canUseAi: tierAtLeast(tier, 'individual'),
    canUsePersonalizedAi: tierAtLeast(tier, 'premium'),
    aiMonthlyQuota,
  }
}

export const PLAN_LABEL: Record<PlanTier, string> = {
  free: 'Gratuito',
  individual: 'SELAH Individual',
  family: 'SELAH Família',
  premium: 'SELAH Premium',
}
