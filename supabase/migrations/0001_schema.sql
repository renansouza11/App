-- ===========================================================================
-- SELAH — 0001 schema inicial
-- Plataforma de espiritualidade familiar.
-- Todas as tabelas vivem em public e são protegidas por RLS (ver 0002).
-- ===========================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
do $$ begin
  create type plan_tier as enum ('free', 'individual', 'family', 'premium');
exception when duplicate_object then null; end $$;

do $$ begin
  create type subscription_status as enum ('trialing', 'active', 'past_due', 'canceled', 'expired', 'pending');
exception when duplicate_object then null; end $$;

do $$ begin
  create type family_role as enum ('owner', 'guardian', 'member', 'child');
exception when duplicate_object then null; end $$;

do $$ begin
  create type devotional_audience as enum ('individual', 'couple', 'family', 'kids');
exception when duplicate_object then null; end $$;

do $$ begin
  create type prayer_category as enum ('familia', 'saude', 'trabalho', 'relacionamentos', 'vida_espiritual', 'outros');
exception when duplicate_object then null; end $$;

do $$ begin
  create type prayer_kind as enum ('pedido', 'gratidao');
exception when duplicate_object then null; end $$;

do $$ begin
  create type content_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- families — o núcleo de isolamento de dados
-- ---------------------------------------------------------------------------
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Minha família',
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists families_owner_idx on public.families(owner_id);

-- ---------------------------------------------------------------------------
-- profiles — espelha auth.users
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  family_id uuid references public.families(id) on delete set null,
  onboarding_completed boolean not null default false,
  timezone text not null default 'America/Sao_Paulo',
  reminder_enabled boolean not null default false,
  reminder_time time,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_family_idx on public.profiles(family_id);

-- ---------------------------------------------------------------------------
-- family_members — integrantes (inclui crianças sem conta de acesso)
-- Para crianças guardamos apenas apelido e faixa etária. Nunca data de
-- nascimento, documento ou qualquer dado sensível.
-- ---------------------------------------------------------------------------
create table if not exists public.family_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete cascade,
  display_name text not null,
  role family_role not null default 'member',
  age_range text check (age_range in ('0-5', '6-9', '10-12', '13-17', '18+')),
  kids_access_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, profile_id)
);
create index if not exists family_members_family_idx on public.family_members(family_id);

-- ---------------------------------------------------------------------------
-- family_preferences — respostas do onboarding
-- ---------------------------------------------------------------------------
create table if not exists public.family_preferences (
  family_id uuid primary key references public.families(id) on delete cascade,
  composition text,                      -- solo | casal | familia_com_filhos | outro
  has_children boolean not null default false,
  age_ranges text[] not null default '{}',
  goals text[] not null default '{}',    -- ver GOALS no app
  daily_minutes int not null default 10 check (daily_minutes between 3 and 60),
  experience_mode text not null default 'ambos' check (experience_mode in ('individual', 'familia', 'ambos')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- plans & subscriptions
-- ---------------------------------------------------------------------------
create table if not exists public.plans (
  id text primary key,                   -- free | individual | family | premium
  tier plan_tier not null,
  name text not null,
  description text,
  price_cents int not null default 0,
  currency text not null default 'BRL',
  interval text not null default 'MONTHLY',
  features jsonb not null default '[]'::jsonb,
  ai_monthly_quota int not null default 0,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.plans(id),
  status subscription_status not null default 'pending',
  -- Referências do provedor de pagamento (Asaas)
  provider text not null default 'asaas',
  provider_customer_id text,
  provider_subscription_id text,
  last_payment_id text,
  billing_type text,                     -- PIX | CREDIT_CARD | BOLETO
  current_period_start timestamptz,
  current_period_end timestamptz,
  canceled_at timestamptz,
  checkout_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists subscriptions_family_idx on public.subscriptions(family_id);
create index if not exists subscriptions_provider_sub_idx on public.subscriptions(provider_subscription_id);
-- Uma assinatura viva por família
create unique index if not exists subscriptions_one_live_per_family
  on public.subscriptions(family_id)
  where status in ('trialing', 'active', 'past_due', 'pending');

-- Log imutável de eventos do provedor — fonte de auditoria dos webhooks
create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'asaas',
  event_id text unique,                  -- id do evento no provedor (idempotência)
  event_type text not null,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  payload jsonb not null,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- devotionals — biblioteca de conteúdo
-- ---------------------------------------------------------------------------
create table if not exists public.devotionals (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null,
  theme text,
  audience devotional_audience not null default 'individual',
  scripture_reference text not null,     -- ex.: "Salmos 23:1-3"
  scripture_text text,                   -- somente domínio público ou licenciado
  scripture_version text default 'ARC (domínio público)',
  context text,
  reflection text not null,
  practical_application text,
  reflection_question text,
  suggested_prayer text,
  reading_minutes int not null default 5,
  cover_image_url text,
  tags text[] not null default '{}',
  status content_status not null default 'published',
  is_premium boolean not null default false,
  publish_on date,                       -- devocional do dia
  source text not null default 'editorial', -- editorial | ai
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists devotionals_publish_idx on public.devotionals(publish_on, audience) where status = 'published';
create index if not exists devotionals_audience_idx on public.devotionals(audience) where status = 'published';

create table if not exists public.devotional_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  family_id uuid references public.families(id) on delete cascade,
  devotional_id uuid not null references public.devotionals(id) on delete cascade,
  completed_at timestamptz not null default now(),
  completed_on date not null default (now() at time zone 'America/Sao_Paulo')::date,
  personal_reflection text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, devotional_id)
);
create index if not exists devotional_progress_user_idx on public.devotional_progress(user_id, completed_on desc);

-- ---------------------------------------------------------------------------
-- spiritual_journeys
-- ---------------------------------------------------------------------------
create table if not exists public.spiritual_journeys (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null,
  subtitle text,
  description text,
  objective text,
  audience devotional_audience not null default 'individual',
  duration_days int not null default 7,
  cover_image_url text,
  accent_color text default '#C4A66A',
  tags text[] not null default '{}',
  status content_status not null default 'published',
  is_premium boolean not null default false,
  sort_order int not null default 0,
  source text not null default 'editorial',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.journey_steps (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.spiritual_journeys(id) on delete cascade,
  day_number int not null,
  title text not null,
  scripture_reference text,
  scripture_text text,
  content text not null,
  reflection_question text,
  activity text,
  suggested_prayer text,
  created_at timestamptz not null default now(),
  unique (journey_id, day_number)
);
create index if not exists journey_steps_journey_idx on public.journey_steps(journey_id, day_number);

create table if not exists public.journey_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  family_id uuid references public.families(id) on delete cascade,
  journey_id uuid not null references public.spiritual_journeys(id) on delete cascade,
  current_day int not null default 1,
  completed_days int[] not null default '{}',
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  last_activity_at timestamptz not null default now(),
  notes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, journey_id)
);
create index if not exists journey_progress_user_idx on public.journey_progress(user_id);

-- ---------------------------------------------------------------------------
-- reading_plans
-- ---------------------------------------------------------------------------
create table if not exists public.reading_plans (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null,
  description text,
  duration_days int not null default 30,
  readings jsonb not null default '[]'::jsonb,  -- [{ day, reference, note }]
  audience devotional_audience not null default 'individual',
  status content_status not null default 'published',
  is_premium boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reading_plan_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  family_id uuid references public.families(id) on delete cascade,
  reading_plan_id uuid not null references public.reading_plans(id) on delete cascade,
  completed_days int[] not null default '{}',
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, reading_plan_id)
);

-- ---------------------------------------------------------------------------
-- family_activities — SELAH Família
-- ---------------------------------------------------------------------------
create table if not exists public.family_activities (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null,
  theme text,
  description text,
  scripture_reference text,
  guardian_reflection text,
  conversation_question text,
  activity_instructions text,
  suggested_prayer text,
  age_ranges text[] not null default '{}',
  duration_minutes int not null default 15,
  kind text not null default 'atividade', -- atividade | desafio | gratidao | conversa
  status content_status not null default 'published',
  is_premium boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.family_activity_log (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  activity_id uuid not null references public.family_activities(id) on delete cascade,
  completed_by uuid references auth.users(id) on delete set null,
  scheduled_for date,
  completed_at timestamptz,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists family_activity_log_family_idx on public.family_activity_log(family_id, scheduled_for);

-- ---------------------------------------------------------------------------
-- SELAH Kids
-- ---------------------------------------------------------------------------
create table if not exists public.kids_contents (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null,
  kind text not null default 'historia',  -- historia | quiz | atividade | desafio
  value_theme text,                       -- amor | respeito | perdao | ...
  age_range text not null default '6-9',
  summary text,
  body text,
  questions jsonb not null default '[]'::jsonb, -- [{ prompt, options[], answerIndex, explanation }]
  scripture_reference text,
  illustration_url text,
  status content_status not null default 'published',
  is_premium boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kids_progress (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  family_member_id uuid references public.family_members(id) on delete cascade,
  content_id uuid not null references public.kids_contents(id) on delete cascade,
  score int,
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists kids_progress_family_idx on public.kids_progress(family_id);

-- ---------------------------------------------------------------------------
-- prayer_entries — PRIVADO por padrão
-- ---------------------------------------------------------------------------
create table if not exists public.prayer_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  family_id uuid references public.families(id) on delete cascade,
  kind prayer_kind not null default 'pedido',
  category prayer_category not null default 'outros',
  title text not null,
  body text,
  is_answered boolean not null default false,
  answered_at timestamptz,
  answer_note text,
  -- Visibilidade: 'private' (só o autor) ou 'family' (núcleo). Padrão privado.
  visibility text not null default 'private' check (visibility in ('private', 'family')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists prayer_entries_user_idx on public.prayer_entries(user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- favorites
-- ---------------------------------------------------------------------------
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content_type text not null check (content_type in ('devotional', 'journey', 'activity', 'reading_plan', 'kids')),
  content_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, content_type, content_id)
);

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text,
  kind text not null default 'info',
  action_url text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- ai_usage — consumo e custo por requisição
-- ---------------------------------------------------------------------------
create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  family_id uuid references public.families(id) on delete set null,
  feature text not null,                 -- devotional | journey | kids | family_questions | reflection
  model text not null,
  prompt_tokens int not null default 0,
  completion_tokens int not null default 0,
  total_tokens int not null default 0,
  estimated_cost_usd numeric(12, 6) not null default 0,
  status text not null default 'success', -- success | error | blocked
  error_message text,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_user_month_idx on public.ai_usage(user_id, created_at desc);
create index if not exists ai_usage_family_idx on public.ai_usage(family_id, created_at desc);

-- ---------------------------------------------------------------------------
-- admin_users
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin', 'editor', 'support')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Triggers updated_at
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'families','profiles','family_members','family_preferences','subscriptions',
    'devotionals','devotional_progress','spiritual_journeys','journey_progress',
    'reading_plans','reading_plan_progress','family_activities','kids_contents',
    'prayer_entries'
  ] loop
    execute format('drop trigger if exists touch_%1$s on public.%1$s', t);
    execute format(
      'create trigger touch_%1$s before update on public.%1$s for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Bootstrap do usuário: cria family + profile + member no primeiro cadastro
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_family_id uuid;
  display text;
begin
  display := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));

  insert into public.families (name, owner_id)
  values (coalesce('Família ' || split_part(display, ' ', 1), 'Minha família'), new.id)
  returning id into new_family_id;

  insert into public.profiles (id, email, full_name, family_id)
  values (new.id, new.email, display, new_family_id);

  insert into public.family_members (family_id, profile_id, display_name, role, age_range)
  values (new_family_id, new.id, display, 'owner', '18+');

  insert into public.family_preferences (family_id) values (new_family_id);

  insert into public.subscriptions (family_id, user_id, plan_id, status)
  values (new_family_id, new.id, 'free', 'active');

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
