/**
 * Tipos do banco SELAH.
 * Escritos à mão a partir de supabase/migrations/0001_schema.sql.
 * Para regenerar automaticamente quando o projeto Supabase existir:
 *   npx supabase gen types typescript --project-id <id> > src/types/database.ts
 */

export type PlanTier = 'free' | 'individual' | 'family' | 'premium'
export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled' | 'expired' | 'pending'
export type FamilyRole = 'owner' | 'guardian' | 'member' | 'child'
export type DevotionalAudience = 'individual' | 'couple' | 'family' | 'kids'
export type PrayerCategory = 'familia' | 'saude' | 'trabalho' | 'relacionamentos' | 'vida_espiritual' | 'outros'
export type PrayerKind = 'pedido' | 'gratidao'
export type ContentStatus = 'draft' | 'published' | 'archived'
export type AgeRange = '0-5' | '6-9' | '10-12' | '13-17' | '18+'

export interface Profile {
  id: string
  email: string | null
  full_name: string | null
  avatar_url: string | null
  family_id: string | null
  onboarding_completed: boolean
  timezone: string
  reminder_enabled: boolean
  reminder_time: string | null
  created_at: string
  updated_at: string
}

export interface Family {
  id: string
  name: string
  owner_id: string
  created_at: string
  updated_at: string
}

export interface FamilyMember {
  id: string
  family_id: string
  profile_id: string | null
  display_name: string
  role: FamilyRole
  age_range: AgeRange | null
  kids_access_enabled: boolean
  created_at: string
  updated_at: string
}

export interface FamilyPreferences {
  family_id: string
  composition: string | null
  has_children: boolean
  age_ranges: string[]
  goals: string[]
  daily_minutes: number
  experience_mode: 'individual' | 'familia' | 'ambos'
  created_at: string
  updated_at: string
}

export interface Plan {
  id: string
  tier: PlanTier
  name: string
  description: string | null
  price_cents: number
  currency: string
  interval: string
  features: string[]
  ai_monthly_quota: number
  is_active: boolean
  sort_order: number
  /** Id do produto no provedor de pagamentos; necessário para criar a recorrência. */
  provider_product_id: string | null
  created_at: string
}

export interface Subscription {
  id: string
  family_id: string
  user_id: string
  plan_id: string
  /** Plano para onde esta assinatura está migrando, enquanto a troca não é paga. */
  pending_plan_id: string | null
  status: SubscriptionStatus
  provider: string
  provider_customer_id: string | null
  provider_subscription_id: string | null
  provider_order_id: string | null
  last_payment_id: string | null
  billing_type: string | null
  current_period_start: string | null
  current_period_end: string | null
  canceled_at: string | null
  checkout_url: string | null
  created_at: string
  updated_at: string
}

export interface Devotional {
  id: string
  slug: string | null
  title: string
  theme: string | null
  audience: DevotionalAudience
  scripture_reference: string
  scripture_text: string | null
  scripture_version: string | null
  context: string | null
  reflection: string
  practical_application: string | null
  reflection_question: string | null
  suggested_prayer: string | null
  reading_minutes: number
  cover_image_url: string | null
  tags: string[]
  status: ContentStatus
  is_premium: boolean
  publish_on: string | null
  source: string
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface DevotionalProgress {
  id: string
  user_id: string
  family_id: string | null
  devotional_id: string
  completed_at: string
  completed_on: string
  personal_reflection: string | null
  created_at: string
  updated_at: string
}

export interface SpiritualJourney {
  id: string
  slug: string | null
  title: string
  subtitle: string | null
  description: string | null
  objective: string | null
  audience: DevotionalAudience
  duration_days: number
  cover_image_url: string | null
  accent_color: string | null
  tags: string[]
  status: ContentStatus
  is_premium: boolean
  sort_order: number
  source: string
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface JourneyStep {
  id: string
  journey_id: string
  day_number: number
  title: string
  scripture_reference: string | null
  scripture_text: string | null
  content: string
  reflection_question: string | null
  activity: string | null
  suggested_prayer: string | null
  created_at: string
}

export interface JourneyProgress {
  id: string
  user_id: string
  family_id: string | null
  journey_id: string
  current_day: number
  completed_days: number[]
  started_at: string
  completed_at: string | null
  last_activity_at: string
  notes: Record<string, string>
  created_at: string
  updated_at: string
}

export interface ReadingPlan {
  id: string
  slug: string | null
  title: string
  description: string | null
  duration_days: number
  readings: { day: number; reference: string; note?: string }[]
  audience: DevotionalAudience
  status: ContentStatus
  is_premium: boolean
  created_at: string
  updated_at: string
}

export interface ReadingPlanProgress {
  id: string
  user_id: string
  family_id: string | null
  reading_plan_id: string
  completed_days: number[]
  started_at: string
  completed_at: string | null
  updated_at: string
}

export interface FamilyActivity {
  id: string
  slug: string | null
  title: string
  theme: string | null
  description: string | null
  scripture_reference: string | null
  guardian_reflection: string | null
  conversation_question: string | null
  activity_instructions: string | null
  suggested_prayer: string | null
  age_ranges: string[]
  duration_minutes: number
  kind: string
  status: ContentStatus
  is_premium: boolean
  created_at: string
  updated_at: string
}

export interface FamilyActivityLog {
  id: string
  family_id: string
  activity_id: string
  completed_by: string | null
  scheduled_for: string | null
  completed_at: string | null
  note: string | null
  created_at: string
}

export interface KidsQuestion {
  prompt: string
  options: string[]
  answerIndex: number
  explanation?: string
}

export interface KidsContent {
  id: string
  slug: string | null
  title: string
  kind: 'historia' | 'quiz' | 'atividade' | 'desafio'
  value_theme: string | null
  age_range: AgeRange
  summary: string | null
  body: string | null
  questions: KidsQuestion[]
  scripture_reference: string | null
  illustration_url: string | null
  status: ContentStatus
  is_premium: boolean
  created_at: string
  updated_at: string
}

export interface PrayerEntry {
  id: string
  user_id: string
  family_id: string | null
  kind: PrayerKind
  category: PrayerCategory
  title: string
  body: string | null
  is_answered: boolean
  answered_at: string | null
  answer_note: string | null
  visibility: 'private' | 'family'
  created_at: string
  updated_at: string
}

export interface Favorite {
  id: string
  user_id: string
  content_type: 'devotional' | 'journey' | 'activity' | 'reading_plan' | 'kids'
  content_id: string
  created_at: string
}

export interface NotificationRow {
  id: string
  user_id: string
  title: string
  body: string | null
  kind: string
  action_url: string | null
  read_at: string | null
  created_at: string
}

export interface AiUsage {
  id: string
  user_id: string | null
  family_id: string | null
  feature: string
  model: string
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  estimated_cost_usd: number
  status: 'success' | 'error' | 'blocked'
  error_message: string | null
  created_at: string
}
