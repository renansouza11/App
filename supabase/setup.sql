-- ===========================================================================
-- SELAH — instalação completa do banco, em um único arquivo.
--
-- GERADO AUTOMATICAMENTE. Não edite aqui: altere as migrations em
-- supabase/migrations/ e rode `npm run db:bundle`.
--
-- Para instalar: Supabase > SQL Editor > New query > cole tudo > Run.
--
-- É idempotente nos pontos em que precisa ser (create ... if not exists,
-- drop policy if exists, on conflict do nothing), então rodar duas vezes não
-- quebra o banco. Ainda assim, rode em um projeto novo.
-- ===========================================================================

-- Migrations incluídas, nesta ordem:
--   0001_schema.sql
--   0002_rls.sql
--   0003_seed_plans.sql
--   0004_seed_content.sql
--   0005_grants.sql
--   0006_rpc_surface.sql
--   0007_provider_default.sql
--   0008_appmax.sql
--   0009_plan_change.sql
--   0010_narrow_privileges.sql
--   0011_rpc_anon.sql
--   0012_cakto.sql


-- >>> 0001_schema.sql <<<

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


-- >>> 0002_rls.sql <<<

-- ===========================================================================
-- SELAH — 0002 Row Level Security
-- Princípios:
--   1. Negar por padrão. Toda tabela com RLS habilitado.
--   2. Isolamento por família. Ninguém lê dados de outro núcleo.
--   3. Diário de oração é privado do autor, salvo compartilhamento explícito.
--   4. O painel admin NUNCA enxerga registros de oração.
--   5. Funções auxiliares são SECURITY DEFINER para evitar recursão de política.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Funções auxiliares
-- ---------------------------------------------------------------------------
create or replace function public.current_family_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select family_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

create or replace function public.is_family_guardian(target_family uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.family_members fm
    where fm.family_id = target_family
      and fm.profile_id = auth.uid()
      and fm.role in ('owner', 'guardian')
  );
$$;

-- Assinatura ativa da família (usada para liberar conteúdo premium)
create or replace function public.family_plan_tier(target_family uuid default null)
returns plan_tier
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.tier
       from public.subscriptions s
       join public.plans p on p.id = s.plan_id
      where s.family_id = coalesce(target_family, public.current_family_id())
        and s.status in ('active', 'trialing')
      order by p.price_cents desc
      limit 1),
    'free'::plan_tier
  );
$$;

revoke execute on function public.current_family_id() from public;
grant execute on function public.current_family_id() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_family_guardian(uuid) to authenticated;
grant execute on function public.family_plan_tier(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Habilitar RLS em tudo
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'families','profiles','family_members','family_preferences','plans','subscriptions',
    'payment_events','devotionals','devotional_progress','spiritual_journeys','journey_steps',
    'journey_progress','reading_plans','reading_plan_progress','family_activities',
    'family_activity_log','kids_contents','kids_progress','prayer_entries','favorites',
    'notifications','ai_usage','admin_users'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
drop policy if exists profiles_select_self on public.profiles;
create policy profiles_select_self on public.profiles
  for select using (
    id = auth.uid()
    or family_id = public.current_family_id()
    or public.is_admin()
  );

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- families
-- ---------------------------------------------------------------------------
drop policy if exists families_select on public.families;
create policy families_select on public.families
  for select using (id = public.current_family_id() or public.is_admin());

drop policy if exists families_update on public.families;
create policy families_update on public.families
  for update using (public.is_family_guardian(id)) with check (public.is_family_guardian(id));

-- ---------------------------------------------------------------------------
-- family_members
-- ---------------------------------------------------------------------------
drop policy if exists family_members_select on public.family_members;
create policy family_members_select on public.family_members
  for select using (family_id = public.current_family_id() or public.is_admin());

drop policy if exists family_members_insert on public.family_members;
create policy family_members_insert on public.family_members
  for insert with check (public.is_family_guardian(family_id));

drop policy if exists family_members_update on public.family_members;
create policy family_members_update on public.family_members
  for update using (public.is_family_guardian(family_id)) with check (public.is_family_guardian(family_id));

drop policy if exists family_members_delete on public.family_members;
create policy family_members_delete on public.family_members
  for delete using (public.is_family_guardian(family_id) and role <> 'owner');

-- ---------------------------------------------------------------------------
-- family_preferences
-- ---------------------------------------------------------------------------
drop policy if exists family_preferences_select on public.family_preferences;
create policy family_preferences_select on public.family_preferences
  for select using (family_id = public.current_family_id() or public.is_admin());

drop policy if exists family_preferences_write on public.family_preferences;
create policy family_preferences_write on public.family_preferences
  for all using (family_id = public.current_family_id()) with check (family_id = public.current_family_id());

-- ---------------------------------------------------------------------------
-- plans — catálogo público (somente leitura)
-- ---------------------------------------------------------------------------
drop policy if exists plans_select on public.plans;
create policy plans_select on public.plans for select using (true);

-- ---------------------------------------------------------------------------
-- subscriptions — leitura pela família; escrita somente pelo servidor
-- (service_role ignora RLS; webhooks e checkout usam o cliente admin)
-- ---------------------------------------------------------------------------
drop policy if exists subscriptions_select on public.subscriptions;
create policy subscriptions_select on public.subscriptions
  for select using (family_id = public.current_family_id() or public.is_admin());

-- payment_events: apenas admin lê. Escrita só via service_role.
drop policy if exists payment_events_select on public.payment_events;
create policy payment_events_select on public.payment_events
  for select using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Conteúdo publicado: legível por qualquer usuário autenticado.
-- A trava de plano (is_premium) é aplicada na camada de aplicação, que conhece
-- o tier vigente; aqui garantimos que rascunhos nunca vazem.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['devotionals','spiritual_journeys','reading_plans','family_activities','kids_contents'] loop
    execute format('drop policy if exists %1$s_select_published on public.%1$s', t);
    execute format($p$
      create policy %1$s_select_published on public.%1$s
        for select to authenticated
        using (status = 'published' or public.is_admin())
    $p$, t);

    execute format('drop policy if exists %1$s_admin_write on public.%1$s', t);
    execute format($p$
      create policy %1$s_admin_write on public.%1$s
        for all to authenticated
        using (public.is_admin()) with check (public.is_admin())
    $p$, t);
  end loop;
end $$;

-- journey_steps segue a jornada
drop policy if exists journey_steps_select on public.journey_steps;
create policy journey_steps_select on public.journey_steps
  for select to authenticated using (
    exists (select 1 from public.spiritual_journeys j where j.id = journey_id and (j.status = 'published' or public.is_admin()))
  );

drop policy if exists journey_steps_admin_write on public.journey_steps;
create policy journey_steps_admin_write on public.journey_steps
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Progresso pessoal
-- ---------------------------------------------------------------------------
drop policy if exists devotional_progress_rw on public.devotional_progress;
create policy devotional_progress_rw on public.devotional_progress
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- A família vê que o devocional foi concluído, mas não a reflexão pessoal.
-- Por isso expomos um VIEW agregado em vez de abrir a tabela.
create or replace view public.family_devotional_activity
with (security_invoker = true) as
  select dp.family_id, dp.devotional_id, dp.user_id, dp.completed_on, p.full_name
    from public.devotional_progress dp
    join public.profiles p on p.id = dp.user_id;

drop policy if exists journey_progress_rw on public.journey_progress;
create policy journey_progress_rw on public.journey_progress
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists reading_plan_progress_rw on public.reading_plan_progress;
create policy reading_plan_progress_rw on public.reading_plan_progress
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Atividades da família — compartilhadas no núcleo
-- ---------------------------------------------------------------------------
drop policy if exists family_activity_log_rw on public.family_activity_log;
create policy family_activity_log_rw on public.family_activity_log
  for all using (family_id = public.current_family_id()) with check (family_id = public.current_family_id());

-- ---------------------------------------------------------------------------
-- Kids — somente responsáveis gerenciam
-- ---------------------------------------------------------------------------
drop policy if exists kids_progress_select on public.kids_progress;
create policy kids_progress_select on public.kids_progress
  for select using (family_id = public.current_family_id());

drop policy if exists kids_progress_write on public.kids_progress;
create policy kids_progress_write on public.kids_progress
  for all using (public.is_family_guardian(family_id)) with check (public.is_family_guardian(family_id));

-- ---------------------------------------------------------------------------
-- prayer_entries — o dado mais sensível do produto
-- Autor sempre lê/escreve o seu. A família só vê o que foi marcado como
-- 'family' pelo próprio autor. Admin NÃO tem acesso — por desenho.
-- ---------------------------------------------------------------------------
drop policy if exists prayer_entries_select on public.prayer_entries;
create policy prayer_entries_select on public.prayer_entries
  for select using (
    user_id = auth.uid()
    or (visibility = 'family' and family_id = public.current_family_id())
  );

drop policy if exists prayer_entries_insert on public.prayer_entries;
create policy prayer_entries_insert on public.prayer_entries
  for insert with check (user_id = auth.uid());

drop policy if exists prayer_entries_update on public.prayer_entries;
create policy prayer_entries_update on public.prayer_entries
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists prayer_entries_delete on public.prayer_entries;
create policy prayer_entries_delete on public.prayer_entries
  for delete using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- favorites / notifications
-- ---------------------------------------------------------------------------
drop policy if exists favorites_rw on public.favorites;
create policy favorites_rw on public.favorites
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications
  for select using (user_id = auth.uid());

drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- ai_usage — o usuário vê o próprio consumo; admin vê tudo. Escrita no servidor.
-- ---------------------------------------------------------------------------
drop policy if exists ai_usage_select on public.ai_usage;
create policy ai_usage_select on public.ai_usage
  for select using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- admin_users — somente admins leem. Promoção de admin só via service_role.
-- ---------------------------------------------------------------------------
drop policy if exists admin_users_select on public.admin_users;
create policy admin_users_select on public.admin_users
  for select using (public.is_admin());


-- >>> 0003_seed_plans.sql <<<

-- ===========================================================================
-- SELAH — 0003 catálogo de planos
-- ===========================================================================
insert into public.plans (id, tier, name, description, price_cents, interval, features, ai_monthly_quota, sort_order)
values
  ('free', 'free', 'Gratuito',
   'Experimente a rotina SELAH sem compromisso.',
   0, 'MONTHLY',
   '["3 devocionais por semana","1 jornada demonstrativa","Diário de oração com até 10 registros","Progresso semanal"]'::jsonb,
   3, 0),

  ('individual', 'individual', 'SELAH Individual',
   'Para quem quer construir uma rotina espiritual consistente.',
   1490, 'MONTHLY',
   '["Devocionais diários ilimitados","Planos de leitura bíblica","Diário de oração completo","Todas as jornadas espirituais","Histórico e retrospectivas"]'::jsonb,
   40, 1),

  ('family', 'family', 'SELAH Família',
   'A experiência completa para o núcleo familiar.',
   2490, 'MONTHLY',
   '["Tudo do plano Individual","Experiências em família","Devocionais para casais","SELAH Kids","Atividades e desafios familiares","Calendário familiar","Histórico compartilhado"]'::jsonb,
   120, 2),

  ('premium', 'premium', 'SELAH Premium',
   'Personalização profunda com inteligência artificial.',
   3490, 'MONTHLY',
   '["Tudo do plano Família","Devocionais gerados sob medida","Jornadas personalizadas com IA","Planos de leitura personalizados","Retrospectivas espirituais mensais","Experiências exclusivas"]'::jsonb,
   400, 3)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  price_cents = excluded.price_cents,
  features = excluded.features,
  ai_monthly_quota = excluded.ai_monthly_quota,
  sort_order = excluded.sort_order;


-- >>> 0004_seed_content.sql <<<

-- ===========================================================================
-- SELAH — 0004 conteúdo editorial inicial
--
-- IMPORTANTE SOBRE TEXTO BÍBLICO:
-- Os trechos abaixo seguem a tradução de João Ferreira de Almeida em edição
-- de domínio público (Revista e Corrigida, 1898/1911). O campo
-- scripture_version registra isso explicitamente. Antes do lançamento
-- comercial, confirme a situação de direitos com assessoria jurídica ou
-- substitua por uma tradução devidamente licenciada — o schema foi desenhado
-- para que a troca seja um UPDATE, sem alteração de código.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Devocionais
-- ---------------------------------------------------------------------------
insert into public.devotionals
  (slug, title, theme, audience, scripture_reference, scripture_text, context, reflection,
   practical_application, reflection_question, suggested_prayer, reading_minutes, tags, is_premium, publish_on)
values
('o-descanso-que-restaura', 'O descanso que restaura', 'Descanso', 'individual',
 'Salmos 23:1-3',
 'O SENHOR é o meu pastor; nada me faltará. Deitar-me faz em verdes pastos, guia-me mansamente a águas tranquilas. Refrigera a minha alma; guia-me pelas veredas da justiça por amor do seu nome.',
 'Davi escreve como alguém que conheceu de perto o ofício de pastorear. Ele sabia o custo de conduzir um rebanho por terrenos áridos e o alívio de encontrar água parada — a única que uma ovelha bebe sem medo.',
 'Há uma diferença entre parar e descansar. Parar é ausência de movimento; descansar é presença de confiança. O salmo não descreve uma vida sem vales, mas uma vida conduzida. O pastor não retira a ovelha do caminho difícil: ele caminha junto, escolhe o ritmo e sabe onde ficam as águas tranquilas. Talvez o cansaço que você sente hoje não seja falta de tempo, mas excesso de autossuficiência — a tentativa de ser, ao mesmo tempo, a ovelha e o pastor.',
 'Antes de abrir o celular hoje, reserve três minutos em silêncio. Não peça nada. Apenas reconheça, em voz baixa, uma área da sua vida em que você tem tentado se conduzir sozinho.',
 'Em que área da sua vida você tem sido pastor de si mesmo?',
 'Senhor, reconheço o meu cansaço e entrego a direção que insisti em segurar. Conduz o meu ritmo hoje. Mostra-me onde estão as águas tranquilas que já preparaste. Amém.',
 5, array['descanso','confianca','salmos'], false, current_date),

('o-valor-do-perdao', 'O valor do perdão', 'Perdão', 'family',
 'Efésios 4:32',
 'Antes sede uns para com os outros benignos, misericordiosos, perdoando-vos uns aos outros, como também Deus vos perdoou em Cristo.',
 'Paulo escreve a uma igreja formada por pessoas de origens muito diferentes, que precisavam aprender a conviver. O perdão aparece não como sentimento, mas como prática comunitária.',
 'Em casa, as ofensas raramente são grandes. São pequenas: a palavra atravessada no fim do dia, a promessa esquecida, o tom que não precisava ser aquele. O perdão familiar não costuma exigir gestos heroicos — exige constância. Perdoar "como Deus perdoou" significa não guardar um registro. Em muitas famílias, o conflito não é resolvido, apenas arquivado; e um arquivo cheio pesa.',
 'Hoje, cada integrante escolhe uma pequena mágoa guardada e a entrega em voz alta, sem explicar quem errou. Só a entrega.',
 'Existe algo pequeno que ficou guardado entre nós nesta semana?',
 'Pai, ensina a nossa casa a perdoar antes que a noite chegue. Que o perdão seja o idioma que as nossas crianças aprendem ouvindo. Amém.',
 7, array['perdao','familia','relacionamentos'], false, current_date),

('quando-a-oracao-parece-silencio', 'Quando a oração parece silêncio', 'Oração', 'individual',
 'Salmos 13:1-2',
 'Até quando te esquecerás de mim, SENHOR? Para sempre? Até quando esconderás de mim o teu rosto? Até quando consultarei com a minha alma, tendo tristeza no meu coração cada dia?',
 'O Salmo 13 é uma das orações mais honestas da Bíblia. Davi não suaviza a pergunta nem pede desculpas por fazê-la.',
 'A Escritura abre espaço para a pergunta sem resposta. Isso diz algo importante sobre o tipo de relação que Deus propõe: uma em que a dúvida não precisa ser escondida para ser aceita. O salmo não termina em desespero, mas também não finge que a espera foi curta. Entre a pergunta e a confiança há seis versículos — e provavelmente muitos dias.',
 'Escreva no seu diário de oração uma pergunta que você ainda não teve coragem de formular. Não tente respondê-la hoje.',
 'Qual pergunta você tem evitado levar a Deus?',
 'Senhor, não entendo o teu silêncio, mas escolho continuar falando contigo dentro dele. Sustenta a minha confiança enquanto espero. Amém.',
 6, array['oracao','duvida','salmos'], false, null),

('o-que-construimos-juntos', 'O que construímos juntos', 'Casamento', 'couple',
 'Eclesiastes 4:9-10',
 'Melhores são dois do que um, porque têm melhor paga do seu trabalho. Porque se um cair, o outro levanta o seu companheiro; mas ai do que estiver só; pois, caindo, não haverá outro que o levante.',
 'O Eclesiastes observa a vida com realismo quase incômodo. Neste trecho, o autor avalia o valor prático da companhia.',
 'O texto não romantiza a união: ele a justifica pela queda. A pergunta que o versículo faz a um casal não é "vocês se amam?", mas "quem levanta quem?". Casamentos resistentes não são os que caem menos, e sim os que desenvolveram o hábito de estender a mão antes que o outro peça.',
 'Reservem dez minutos hoje. Cada um responde: "esta semana, eu precisei de você e não pedi".',
 'Em que momento desta semana você precisou do outro e não disse?',
 'Senhor, obrigado por não nos deixares sozinhos. Ensina-nos a pedir ajuda cedo e a oferecê-la sem cobrança. Amém.',
 6, array['casamento','uniao','eclesiastes'], true, null),

('gratidao-que-enxerga', 'Gratidão que enxerga', 'Gratidão', 'individual',
 '1 Tessalonicenses 5:18',
 'Em tudo dai graças, porque esta é a vontade de Deus em Cristo Jesus para convosco.',
 'Paulo escreve a uma comunidade jovem, sob pressão externa, e inclui a gratidão entre as instruções finais da carta.',
 'O texto diz "em tudo", não "por tudo". A diferença é decisiva. Gratidão não é fingir que a dor é boa; é treinar o olhar para enxergar o que permanece de pé no meio dela. Quem só agradece quando tudo vai bem não desenvolveu gratidão — desenvolveu entusiasmo, que é mais frágil.',
 'Liste três coisas concretas desta semana. Nada genérico: nomes, horários, detalhes.',
 'O que permaneceu de pé nesta semana que você ainda não agradeceu?',
 'Senhor, treina o meu olhar. Que eu veja hoje aquilo que a pressa apagou. Amém.',
 4, array['gratidao','rotina'], false, null),

('ensinar-pelo-que-se-vive', 'Ensinar pelo que se vive', 'Paternidade', 'family',
 'Deuteronômio 6:6-7',
 'E estas palavras, que hoje te ordeno, estarão no teu coração; e as intimarás a teus filhos, e delas falarás assentado em tua casa, e andando pelo caminho, e deitando-te, e levantando-te.',
 'A instrução é dada a uma geração prestes a se estabelecer em uma terra nova, com o risco de perder a memória da própria fé.',
 'O texto não pede uma aula. Pede conversa em trânsito: sentado, andando, deitando, levantando. A fé que atravessa gerações raramente é transmitida em momentos solenes; ela escorre pelas frestas do dia comum. Antes de "intimar a teus filhos", o texto diz "estarão no teu coração" — a ordem importa. Não se transmite o que não se habita.',
 'Escolha um trajeto curto do dia (o caminho da escola, o jantar) e, sem transformar em lição, conte uma coisa que você aprendeu com Deus esta semana.',
 'Que momento comum do dia pode virar um espaço de conversa sobre fé?',
 'Pai, que a nossa casa ensine mais pelo que vive do que pelo que fala. Amém.',
 6, array['filhos','familia','deuteronomio'], false, null),

('a-coragem-de-recomecar', 'A coragem de recomeçar', 'Recomeço', 'individual',
 'Lamentações 3:22-23',
 'As misericórdias do SENHOR são a causa de não sermos consumidos, porque as suas misericórdias não têm fim; novas são cada manhã; grande é a tua fidelidade.',
 'Lamentações é escrito diante de uma cidade destruída. O capítulo 3 é o ponto em que o lamento se vira para a esperança sem negar a ruína.',
 'A promessa não é de que não haverá perdas, mas de que a manhã seguinte não herda a dívida da anterior. Muita gente carrega para hoje a condenação de ontem, como se a misericórdia tivesse validade vencida. O texto desmonta isso com uma frase simples: novas a cada manhã.',
 'Nomeie uma falha que você continua pagando mentalmente e declare, em voz alta, que hoje é uma manhã nova.',
 'O que de ontem você ainda está carregando para hoje?',
 'Senhor, recebo a misericórdia desta manhã. Que eu não viva o dia de hoje pagando por ontem. Amém.',
 5, array['recomeco','misericordia','esperanca'], false, null),

('o-primeiro-passo-da-fe', 'O primeiro passo da fé', 'Fé', 'kids',
 'Hebreus 11:1',
 'Ora, a fé é o firme fundamento das coisas que se esperam, e a prova das coisas que se não veem.',
 'A carta aos Hebreus apresenta uma lista de pessoas comuns que confiaram em Deus antes de ver o resultado.',
 'Ter fé é como acender a lanterna numa trilha à noite: a luz não mostra o caminho inteiro, mostra o próximo passo. Deus costuma iluminar um passo de cada vez — não porque queira esconder algo, mas porque a confiança se aprende caminhando.',
 'Desenhe um caminho com pedras. Em cada pedra, escreva uma coisa que você quer pedir coragem a Deus.',
 'Qual é o próximo passo que você precisa de coragem para dar?',
 'Deus, obrigado por caminhar comigo. Me dá coragem para o próximo passo. Amém.',
 4, array['fe','criancas','coragem'], false, null)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Jornadas espirituais
-- ---------------------------------------------------------------------------
insert into public.spiritual_journeys (slug, title, subtitle, description, objective, audience, duration_days, tags, is_premium, sort_order)
values
('7-dias-de-oracao-em-familia', '7 dias de oração em família',
 'Uma semana para transformar a oração em hábito doméstico',
 'Sete encontros curtos — de dez a quinze minutos — pensados para famílias que querem começar a orar juntas sem constrangimento e sem roteiro rígido.',
 'Estabelecer um momento diário de oração compartilhada entre os integrantes da casa.',
 'family', 7, array['oracao','familia','iniciante'], false, 1),

('21-dias-de-gratidao', '21 dias de gratidão',
 'Treine o olhar para enxergar o que já está ali',
 'Três semanas de exercícios curtos de gratidão, com registros guiados e uma retrospectiva ao final.',
 'Desenvolver gratidão como prática diária e não como reação a boas notícias.',
 'individual', 21, array['gratidao','habito'], false, 2),

('14-dias-de-uniao-no-casamento', '14 dias de união no casamento',
 'Duas semanas de conversas que vocês vêm adiando',
 'Catorze encontros para casais, cada um com uma leitura breve, uma pergunta honesta e um gesto prático.',
 'Fortalecer a comunicação e a vida espiritual do casal.',
 'couple', 14, array['casamento','comunicacao'], true, 3),

('30-dias-fortalecendo-a-fe', '30 dias fortalecendo a fé',
 'Um mês de fundamentos para quem quer firmar o que crê',
 'Trinta leituras sequenciais sobre os alicerces da fé cristã, com aplicação prática diária.',
 'Consolidar os fundamentos da fé e criar constância na leitura bíblica.',
 'individual', 30, array['fe','fundamentos'], true, 4),

('14-dias-nos-salmos', '14 dias nos Salmos',
 'Aprenda a orar com as palavras que a Escritura já oferece',
 'Duas semanas percorrendo salmos de lamento, confiança e louvor.',
 'Ampliar o vocabulário de oração a partir dos Salmos.',
 'individual', 14, array['salmos','oracao'], false, 5),

('7-dias-de-comunhao-familiar', '7 dias de comunhão familiar',
 'Sete gestos simples para reaproximar a casa',
 'Uma semana de atividades curtas que reconstroem a convivência entre os integrantes da família.',
 'Criar momentos intencionais de convivência e escuta dentro de casa.',
 'family', 7, array['familia','convivencia'], false, 6)
on conflict (slug) do nothing;

-- Etapas da jornada "7 dias de oração em família"
insert into public.journey_steps (journey_id, day_number, title, scripture_reference, scripture_text, content, reflection_question, activity, suggested_prayer)
select j.id, s.day_number, s.title, s.ref, s.verse, s.content, s.question, s.activity, s.prayer
from public.spiritual_journeys j,
(values
 (1, 'Começar sem fórmula', 'Mateus 6:7',
  'E, orando, não useis de vãs repetições, como os gentios, que pensam que por muito falarem serão ouvidos.',
  'O primeiro obstáculo da oração em família costuma ser a vergonha. Ninguém quer orar errado na frente de quem convive com a gente todos os dias. Jesus desarma isso logo no início: não é a eloquência que é ouvida. Comecem pequeno — uma frase por pessoa é suficiente para o primeiro dia.',
  'O que te deixa constrangido na hora de orar em voz alta?',
  'Cada integrante completa a frase: "Senhor, hoje eu preciso de...". Uma frase, sem explicar.',
  'Senhor, tira de nós o medo de orar errado. Amém.'),
 (2, 'Agradecer antes de pedir', 'Filipenses 4:6',
  'Não estejais inquietos por coisa alguma; antes as vossas petições sejam em tudo conhecidas diante de Deus, pela oração e súplica, com ação de graças.',
  'A ordem do versículo é intencional: ação de graças acompanha a petição. Quando a família começa agradecendo, o pedido deixa de soar como cobrança e passa a soar como conversa.',
  'O que aconteceu hoje que merece um obrigado?',
  'Antes de qualquer pedido, cada um agradece por algo específico do dia de hoje.',
  'Pai, obrigado pelo que recebemos hoje, mesmo pelo que não percebemos. Amém.'),
 (3, 'Orar pelos nomes', 'Tiago 5:16',
  'Confessai as vossas culpas uns aos outros, e orai uns pelos outros, para que sareis.',
  'Orar genericamente é confortável. Orar por nomes expõe. Hoje a família ora por pessoas específicas — de preferência alguém que não está na sala.',
  'Quem precisa de oração e provavelmente não sabe disso?',
  'Cada integrante escolhe uma pessoa e ora por ela em voz alta, dizendo o nome.',
  'Senhor, cuida das pessoas que colocamos diante de ti hoje. Amém.'),
 (4, 'O silêncio também é oração', 'Salmos 46:10',
  'Aquietai-vos, e sabei que eu sou Deus.',
  'Famílias barulhentas podem aprender a ficar em silêncio juntas. Dois minutos sem palavra alguma parecem longos no começo — e é exatamente esse o exercício.',
  'Como a sua família lida com o silêncio?',
  'Dois minutos de silêncio em conjunto. Ao final, cada um diz uma palavra apenas.',
  'Deus, ensina-nos a ouvir. Amém.'),
 (5, 'Pedir perdão em voz alta', 'Efésios 4:26',
  'Irai-vos, e não pequeis; não se ponha o sol sobre a vossa ira.',
  'O quinto dia é o mais difícil. Pedir perdão dentro de casa custa mais do que fora dela, porque não há plateia para impressionar.',
  'Existe algo que precisa ser dito hoje antes do sol se pôr?',
  'Quem quiser, pede perdão por algo pequeno desta semana. Ninguém é obrigado.',
  'Pai, que o perdão circule nesta casa com naturalidade. Amém.'),
 (6, 'Orar pelo que ainda não aconteceu', 'Provérbios 16:9',
  'O coração do homem considera o seu caminho, mas o SENHOR lhe dirige os passos.',
  'A oração também é um jeito de entregar o futuro. Hoje a família ora por decisões que ainda estão em aberto.',
  'Que decisão a nossa família precisa entregar?',
  'Escrevam juntos, em um papel, uma decisão em aberto. Guardem o papel.',
  'Senhor, dirige os nossos passos nas escolhas que ainda não fizemos. Amém.'),
 (7, 'Fechar e recomeçar', 'Salmos 103:17',
  'Mas a misericórdia do SENHOR é desde a eternidade e até a eternidade sobre aqueles que o temem.',
  'A última etapa não é um encerramento, é um combinado. Escolham juntos o horário fixo da oração familiar daqui para frente.',
  'Qual horário cabe de verdade na rotina da nossa casa?',
  'Definam dia, hora e duração. Anotem no calendário familiar do SELAH.',
  'Senhor, obrigado por esta semana. Sustenta o que começamos. Amém.')
) as s(day_number, title, ref, verse, content, question, activity, prayer)
where j.slug = '7-dias-de-oracao-em-familia'
on conflict (journey_id, day_number) do nothing;

-- ---------------------------------------------------------------------------
-- Planos de leitura
-- ---------------------------------------------------------------------------
insert into public.reading_plans (slug, title, description, duration_days, audience, readings, is_premium)
values
('evangelho-de-joao-21-dias', 'Evangelho de João em 21 dias',
 'Um capítulo por dia, com uma nota curta de contexto.', 21, 'individual',
 '[{"day":1,"reference":"João 1","note":"O Verbo que se fez carne."},
   {"day":2,"reference":"João 2","note":"O primeiro sinal, em uma festa de casamento."},
   {"day":3,"reference":"João 3","note":"A conversa noturna com Nicodemos."},
   {"day":4,"reference":"João 4","note":"A mulher samaritana e a água viva."},
   {"day":5,"reference":"João 5","note":"A cura em Betesda."}]'::jsonb,
 false),
('salmos-para-a-noite', 'Salmos para a noite',
 'Catorze salmos curtos para encerrar o dia.', 14, 'individual',
 '[{"day":1,"reference":"Salmos 4","note":"Em paz me deitarei."},
   {"day":2,"reference":"Salmos 23","note":"O pastor conduz."},
   {"day":3,"reference":"Salmos 91","note":"Abrigo e refúgio."}]'::jsonb,
 false),
('proverbios-em-familia', 'Provérbios em família',
 'Trinta leituras curtas com perguntas para conversar à mesa.', 30, 'family',
 '[{"day":1,"reference":"Provérbios 1","note":"O começo do conhecimento."},
   {"day":2,"reference":"Provérbios 3","note":"Confiar de todo o coração."}]'::jsonb,
 true)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Atividades familiares
-- ---------------------------------------------------------------------------
insert into public.family_activities
 (slug, title, theme, description, scripture_reference, guardian_reflection, conversation_question,
  activity_instructions, suggested_prayer, age_ranges, duration_minutes, kind, is_premium)
values
('caixa-do-perdao', 'A caixa do perdão', 'Perdão',
 'Uma atividade curta para ensinar que mágoas guardadas pesam.',
 'Efésios 4:32',
 'Crianças aprendem perdão observando adultos pedirem perdão. Antes de conduzir a atividade, pense em algo pequeno pelo qual você pode se desculpar hoje.',
 'O que é mais difícil: pedir perdão ou perdoar?',
 'Cada pessoa escreve em um papel uma mágoa pequena, sem assinar. Todos colocam na mesma caixa. Juntos, fechem a caixa e orem. Ao final, descartem os papéis sem ler.',
 'Pai, ensina a nossa casa a não guardar o que machuca. Amém.',
 array['6-9','10-12','13-17','18+'], 20, 'atividade', false),

('jantar-das-perguntas', 'O jantar das perguntas', 'Convivência',
 'Transforme um jantar comum em uma conversa de verdade.',
 'Deuteronômio 6:7',
 'Conversas profundas raramente acontecem quando são anunciadas. Deixe as perguntas sobre a mesa e permita que o jantar siga normalmente.',
 'Qual foi o melhor e o pior momento da sua semana?',
 'Escreva cinco perguntas em papéis e coloque em um pote no centro da mesa. Cada pessoa sorteia uma durante o jantar.',
 'Senhor, obrigado por esta mesa e por quem está ao redor dela. Amém.',
 array['6-9','10-12','13-17','18+'], 30, 'conversa', false),

('desafio-dos-sete-obrigados', 'Desafio dos sete obrigados', 'Gratidão',
 'Um desafio semanal de gratidão para toda a casa.',
 '1 Tessalonicenses 5:18',
 'Gratidão em família funciona melhor quando é específica. Evite agradecimentos genéricos.',
 'Por quem na nossa família você é grato esta semana?',
 'Durante sete dias, cada integrante agradece a outro integrante por algo específico. Registre no mural da família.',
 'Pai, obrigado por cada pessoa desta casa. Amém.',
 array['6-9','10-12','13-17','18+'], 10, 'desafio', true)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- SELAH Kids
-- ---------------------------------------------------------------------------
insert into public.kids_contents (slug, title, kind, value_theme, age_range, summary, body, questions, scripture_reference, is_premium)
values
('davi-e-golias', 'Davi e o gigante', 'historia', 'Coragem', '6-9',
 'Um menino pequeno, um gigante enorme e uma coragem que não vinha do tamanho.',
 'Davi era o menor da família. Cuidava das ovelhas enquanto seus irmãos mais velhos iam para a guerra. Quando chegou ao acampamento, todos estavam com medo de um guerreiro gigante chamado Golias. Davi olhou para o gigante e não pensou "ele é grande demais para mim". Pensou "ele é grande demais para escapar". Davi pegou cinco pedras, uma funda, e foi. Não porque fosse forte — porque confiava em Deus. O gigante caiu.',
 '[{"prompt":"O que Davi cuidava antes da batalha?","options":["Ovelhas","Cavalos","Navios"],"answerIndex":0,"explanation":"Davi era pastor de ovelhas."},
   {"prompt":"De onde vinha a coragem de Davi?","options":["Do tamanho dele","Da confiança em Deus","Da armadura"],"answerIndex":1,"explanation":"Davi confiava em Deus, não na própria força."}]'::jsonb,
 '1 Samuel 17', false),

('quiz-da-gratidao', 'Quiz: o que é gratidão?', 'quiz', 'Gratidão', '6-9',
 'Um quiz rápido para entender o que significa agradecer.',
 null,
 '[{"prompt":"Gratidão é...","options":["Agradecer só quando ganhamos presentes","Perceber e agradecer o que já temos","Pedir mais coisas"],"answerIndex":1,"explanation":"Gratidão é enxergar o que já está ali."},
   {"prompt":"Podemos agradecer por coisas pequenas?","options":["Sim","Não, só por coisas grandes"],"answerIndex":0,"explanation":"As coisas pequenas também são presentes."}]'::jsonb,
 '1 Tessalonicenses 5:18', false),

('a-ovelha-perdida', 'A ovelha que se perdeu', 'historia', 'Amor', '6-9',
 'Um pastor deixa noventa e nove para procurar uma.',
 'Um pastor tinha cem ovelhas. Uma se perdeu. Ele poderia ter pensado: "tenho noventa e nove, está bom". Mas não achou bom. Deixou as outras em segurança e foi procurar aquela. Procurou até encontrar. Quando achou, não ficou bravo — colocou a ovelha nos ombros e voltou feliz. Jesus contou essa história para explicar como Deus procura cada pessoa.',
 '[{"prompt":"Quantas ovelhas o pastor foi procurar?","options":["Uma","Dez","Nenhuma"],"answerIndex":0,"explanation":"Ele foi atrás da única que se perdeu."}]'::jsonb,
 'Lucas 15:4-6', true)
on conflict (slug) do nothing;


-- >>> 0005_grants.sql <<<

-- =============================================================================
-- 0005 — Permissões de tabela (GRANT)
-- =============================================================================
-- RLS decide QUAIS LINHAS um papel enxerga. O GRANT decide se o papel sequer
-- pode encostar na tabela. São dois controles independentes: sem o GRANT, a
-- requisição falha com "permission denied" antes de qualquer política rodar.
--
-- Um projeto Supabase novo já concede esses privilégios por default privileges
-- do papel `postgres`. Declarar aqui remove a dependência desse comportamento
-- implícito: as migrations passam a descrever sozinhas o estado de segurança,
-- e rodam igual em Supabase, em Postgres local e em CI.
--
-- Ordem de leitura: 0002_rls.sql define as políticas; este arquivo apenas abre
-- a porta para que elas sejam avaliadas.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- authenticated — usuário logado no aplicativo.
-- O alcance real de cada linha é limitado pelas políticas de 0002_rls.sql.
-- -----------------------------------------------------------------------------
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- -----------------------------------------------------------------------------
-- anon — visitante não autenticado.
-- Só a tabela de planos, que alimenta a página pública de preços. Nenhuma
-- tabela com dado pessoal é exposta, e o diário de oração em hipótese alguma.
-- -----------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
grant select on public.plans to anon;

-- -----------------------------------------------------------------------------
-- service_role — usado apenas no servidor (webhook de pagamento, painel admin,
-- telemetria de IA). Ignora RLS por definição, então nunca vai para o cliente.
-- -----------------------------------------------------------------------------
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- -----------------------------------------------------------------------------
-- Tabelas criadas depois desta migration herdam o mesmo desenho.
-- -----------------------------------------------------------------------------
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Diário de oração — exceção deliberada.
--
-- `service_role` tem BYPASSRLS: nenhuma política de 0002_rls.sql o detém. O que
-- o detém é a ausência do privilégio de tabela. Revogar aqui torna o diário
-- inalcançável para o cliente administrativo do servidor — não por disciplina
-- de código, mas porque o banco recusa.
--
-- Consequência prática: qualquer código futuro que tente ler prayer_entries com
-- a chave de serviço falha de imediato, em vez de vazar em silêncio. O acesso
-- legítimo continua existindo pelo cliente do próprio usuário, sob RLS.
-- -----------------------------------------------------------------------------
revoke all on public.prayer_entries from service_role, anon;

alter default privileges in schema public revoke all on tables from anon;


-- >>> 0006_rpc_surface.sql <<<

-- ===========================================================================
-- SELAH — 0006 endurecimento da superfície RPC
--
-- O Supabase concede EXECUTE a anon/authenticated em toda função nova do
-- schema public, por default privileges. O efeito é que cada função nasce
-- publicada em /rest/v1/rpc/<nome>, inclusive as que nunca deveriam ser
-- chamadas de fora. O linter do próprio Supabase aponta isso.
--
--   handle_new_user   é função de gatilho. Chamá-la por RPC não faz sentido
--                     (ela depende de `new`, que só existe num gatilho). O
--                     gatilho continua disparando depois da revogação: o
--                     PostgreSQL verifica EXECUTE na criação do gatilho, não
--                     a cada disparo. Verificado no banco real: um insert em
--                     auth.users ainda cria perfil, família, membro `owner`,
--                     preferências e assinatura free/active.
--
--   family_plan_tier  é SECURITY DEFINER e responde sobre QUALQUER família
--                     cujo id o chamador informe — vazamento pequeno, mas
--                     atravessa o isolamento entre famílias, que é regra do
--                     projeto. Nenhuma política e nenhum trecho do aplicativo
--                     a usa. Fica revogada; se um dia for necessária, o GRANT
--                     volta de propósito e com escopo pensado.
--
-- is_admin, current_family_id e is_family_guardian continuam executáveis.
-- Políticas com role `public` dependem delas: revogar trocaria "nenhuma
-- linha" por erro de permissão, inclusive para visitante anônimo. E nenhuma
-- das três revela dado de terceiro — todas respondem sobre quem chama, e
-- devolvem false/null para quem não está autenticado.
-- ===========================================================================

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.family_plan_tier(uuid) from public, anon, authenticated;

-- Função de gatilho sem search_path fixo: a resolução de nomes dependeria do
-- search_path de quem dispara o gatilho.
alter function public.touch_updated_at() set search_path = public, pg_temp;


-- >>> 0007_provider_default.sql <<<

-- ===========================================================================
-- SELAH — 0007 provedor de pagamento padrão
--
-- A troca do Asaas pelo Mercado Pago não exigiu mudança de estrutura: as
-- colunas sempre foram agnósticas (provider, provider_customer_id,
-- provider_subscription_id, last_payment_id, billing_type, checkout_url).
-- Só o valor padrão da coluna `provider` precisava mudar.
--
-- Linhas antigas não são reescritas de propósito: se um dia existir assinatura
-- criada no Asaas, o registro deve continuar dizendo a verdade sobre onde ela
-- nasceu. O código grava o provedor explicitamente a cada inserção.
-- ===========================================================================

alter table public.subscriptions alter column provider set default 'mercadopago';
alter table public.payment_events alter column provider set default 'mercadopago';


-- >>> 0008_appmax.sql <<<

-- ---------------------------------------------------------------------------
-- 0008 — Appmax como provedor de pagamentos
-- ---------------------------------------------------------------------------
-- A 0001 criou as colunas de pagamento já agnósticas de provedor, então nada
-- estrutural muda aqui. O que muda:
--
--   1. o default de `provider` passa a ser 'appmax' (a 0007 tinha posto
--      'mercadopago'; a 0001 ainda diz 'asaas' no arquivo, de propósito: é
--      migration já aplicada e reescrevê-la faria o arquivo divergir do banco);
--
--   2. `plans.provider_product_id` guarda o id do produto cadastrado no painel
--      da Appmax. É ele que a criação de assinatura recorrente exige
--      (`products: [{ product_id, quantity }]`) — o preço da renovação vem do
--      catálogo da Appmax, não do nosso corpo de requisição. Sem esse id a
--      primeira cobrança funciona e a recorrência não é criada;
--
--   3. `subscriptions.provider_order_id` guarda o id do pedido da Appmax. Na
--      Appmax o pedido vem antes da assinatura (ela "nasce de um pedido já
--      aprovado"), então entre o checkout e a confirmação só existe o pedido —
--      e é por ele que o webhook encontra a linha certa.
-- ---------------------------------------------------------------------------

alter table public.subscriptions alter column provider set default 'appmax';
alter table public.payment_events alter column provider set default 'appmax';

alter table public.plans
  add column if not exists provider_product_id text;

alter table public.subscriptions
  add column if not exists provider_order_id text;

comment on column public.plans.provider_product_id is
  'Id do produto no provedor de pagamentos, usado para criar a recorrência. Preenchido manualmente após cadastrar o produto no painel.';

comment on column public.subscriptions.provider_order_id is
  'Id do pedido no provedor. Na Appmax a assinatura nasce de um pedido aprovado, então o pedido existe antes da assinatura.';

-- Busca do webhook: ele chega com o id do pedido e precisa achar a assinatura.
create index if not exists subscriptions_provider_order_id_idx
  on public.subscriptions(provider_order_id)
  where provider_order_id is not null;

create index if not exists subscriptions_provider_subscription_id_idx
  on public.subscriptions(provider_subscription_id)
  where provider_subscription_id is not null;


-- >>> 0009_plan_change.sql <<<

-- ---------------------------------------------------------------------------
-- 0009 — troca de plano com assinatura já ativa
-- ---------------------------------------------------------------------------
-- O índice `subscriptions_one_live_per_family` (0001) garante uma assinatura
-- viva por família: é ele que impede duas cobranças simultâneas pela mesma
-- família. Mas ele também impedia a troca de plano de quem já tem assinatura
-- ativa: inserir uma segunda linha `pending` para o novo plano violava o índice,
-- e o botão "Mudar para este plano" falhava.
--
-- A correção não afrouxa o índice. Em vez de abrir espaço para uma segunda
-- linha, a troca fica estacionada na própria linha viva: `pending_plan_id`
-- guarda o plano para onde se vai, e `provider_order_id` guarda o pedido que
-- paga essa troca. O assinante continua com o acesso do plano atual até a
-- cobrança ser confirmada; só então o webhook promove `plan_id`.
--
-- Se a cobrança da troca for recusada, nada muda: `pending_plan_id` é limpo e o
-- plano antigo continua valendo. É o modo de falhar certo — ninguém perde o que
-- já pagou por causa de uma troca que não deu certo.
-- ---------------------------------------------------------------------------

alter table public.subscriptions
  add column if not exists pending_plan_id text references public.plans(id);

comment on column public.subscriptions.pending_plan_id is
  'Plano para o qual esta assinatura está migrando, enquanto a cobrança da troca não é confirmada. Nulo fora de uma troca.';


-- >>> 0010_narrow_privileges.sql <<<

-- ---------------------------------------------------------------------------
-- 0010 — estreitar privilégios de tabela herdados do Supabase
-- ---------------------------------------------------------------------------
-- A 0005 declarou o que `authenticated` DEVE ter: select, insert, update,
-- delete. O que ela não fez foi retirar o que o projeto Supabase já concede por
-- conta própria. Um projeto novo nasce com `alter default privileges in schema
-- public grant all on tables to authenticated, service_role` definido pelo papel
-- `postgres`, de modo que toda tabela criada pelas migrations recebe `arwdDxtm`:
-- além dos quatro privilégios pretendidos, também TRUNCATE, REFERENCES, TRIGGER
-- e MAINTAIN. Como a 0005 só somava GRANTs, os quatro excedentes passavam
-- despercebidos — e o arquivo não descrevia o estado real do banco.
--
-- O que mais importa aqui é o TRUNCATE. Diferente de DELETE, ele NÃO passa por
-- Row Level Security: o PostgreSQL verifica apenas o privilégio de tabela. Com
-- TRUNCATE em `prayer_entries`, o papel do usuário logado teria, no nível do
-- banco, como apagar o diário de oração de todas as famílias de uma vez — o
-- oposto exato da regra de isolamento do projeto. Hoje isso não é alcançável
-- pela aplicação (o PostgREST não expõe TRUNCATE e nenhuma função SECURITY
-- INVOKER o executa), então não é uma falha explorável: é um privilégio que
-- nunca deveria ter existido e cuja única proteção era a ausência de um caminho
-- até ele. Segurança que depende de não haver caminho é segurança emprestada.
--
-- REFERENCES permitiria criar chave estrangeira apontando para essas tabelas, o
-- que vaza existência de linhas por erro de integridade. TRIGGER permitiria
-- anexar gatilho a tabela alheia. MAINTAIN (PostgreSQL 17+) libera VACUUM,
-- ANALYZE e REINDEX. Nenhum deles é usado pelo aplicativo.
--
-- `service_role` mantém os seus: ele roda apenas no servidor, já ignora RLS por
-- definição e é o papel das rotinas administrativas. Em `prayer_entries` ele
-- continua sem privilégio algum, pela revogação da 0005.
-- ---------------------------------------------------------------------------

-- 1. Tabelas que já existem.
revoke truncate, references, trigger on all tables in schema public from authenticated, anon;

-- MAINTAIN só existe a partir do PostgreSQL 17; em 16 o comando nem analisa.
do $$
begin
  if current_setting('server_version_num')::int >= 170000 then
    execute 'revoke maintain on all tables in schema public from authenticated, anon';
  end if;
end $$;

-- 2. Tabelas futuras. A 0005 já somava os quatro privilégios pretendidos ao
--    default do projeto; aqui o excedente é retirado, para que uma tabela nova
--    nasça com exatamente o que a 0005 declara.
alter default privileges in schema public
  revoke truncate, references, trigger on tables from authenticated;

do $$
begin
  if current_setting('server_version_num')::int >= 170000 then
    execute 'alter default privileges in schema public revoke maintain on tables from authenticated';
  end if;
end $$;

-- 3. O diário de oração permanece fora do alcance do papel de serviço.
--    Repetido de propósito: é a garantia que mais importa no projeto, e um
--    `grant all ... to service_role` futuro reabriria o acesso em silêncio.
revoke all on public.prayer_entries from service_role, anon;


-- >>> 0011_rpc_anon.sql <<<

-- ---------------------------------------------------------------------------
-- 0011 — tirar as funções auxiliares do alcance do visitante anônimo
-- ---------------------------------------------------------------------------
-- A 0002 termina com `revoke execute on function public.current_family_id()
-- from public` seguido de `grant ... to authenticated`, declarando a intenção:
-- essa função é do usuário logado. A intenção não se cumpriu. `revoke ... from
-- public` remove apenas a entrada PUBLIC da ACL; um projeto Supabase concede
-- EXECUTE a `anon` NOMINALMENTE, por default privileges do papel `postgres`
-- (`defaclacl` do tipo `f` traz `anon=X`). A concessão nominal sobrevive à
-- revogação do PUBLIC, e `anon` continuou podendo chamar
-- `/rest/v1/rpc/current_family_id`. O linter do Supabase aponta as três.
--
-- É o mesmo descuido que a 0010 corrigiu nos privilégios de tabela: declarar o
-- GRANT pretendido sem retirar o que o projeto já concedeu por conta própria.
-- A 0006 acertou porque nomeia `anon` e `authenticated` na revogação; aqui
-- fazemos igual.
--
-- Não há vazamento a reparar: as três respondem sobre QUEM CHAMA e, sem sessão,
-- `auth.uid()` é nulo — `current_family_id()` devolve nulo, `is_admin()` e
-- `is_family_guardian()` devolvem falso. O que se corrige é a diferença entre o
-- que as migrations dizem e o que o banco faz, que é justamente o que a 0005 se
-- propôs a eliminar.
--
-- `authenticated` CONTINUA com EXECUTE nas três, de propósito. As políticas de
-- 0002 são criadas sem `to <role>`, portanto valem para o papel `public` e são
-- avaliadas com o papel de quem consulta; retirar o EXECUTE do usuário logado
-- trocaria "nenhuma linha" por erro de permissão em quase toda consulta do
-- aplicativo. O linter segue avisando sobre isso, e o aviso é aceito: as três
-- não revelam dado de terceiro.
--
-- Revogar de `anon` é seguro porque nenhuma política avaliável por `anon` as
-- chama: o único privilégio de tabela de `anon` é SELECT em `plans`, cuja
-- política `plans_select` é `using (true)`. Verificado no banco real depois
-- desta migration: visitante anônimo continua lendo os quatro planos.
--
-- `touch_updated_at` entra junto. É função de gatilho — chamá-la por RPC não
-- faz sentido (depende de `new`), e os gatilhos continuam disparando porque o
-- PostgreSQL confere EXECUTE na criação do gatilho, não a cada disparo. Mesmo
-- raciocínio que a 0006 aplicou a `handle_new_user`.
-- ---------------------------------------------------------------------------

revoke execute on function public.current_family_id()           from public, anon;
revoke execute on function public.is_admin()                    from public, anon;
revoke execute on function public.is_family_guardian(uuid)      from public, anon;
revoke execute on function public.touch_updated_at()            from public, anon, authenticated;

-- Funções criadas depois desta migration não nascem publicadas para o visitante.
alter default privileges in schema public revoke execute on functions from anon;


-- >>> 0012_cakto.sql <<<

-- ---------------------------------------------------------------------------
-- 0012 — Cakto como provedor de pagamentos, com checkout hospedado
-- ---------------------------------------------------------------------------
-- A troca de provedor em si não mexe em estrutura: as colunas de pagamento são
-- agnósticas desde a 0001. O que muda o desenho é o MODELO de checkout.
--
-- Antes o cartão era tokenizado no nosso formulário e a cobrança partia do
-- nosso servidor, então sabíamos de quem era o pagamento porque nós o
-- iniciávamos. Na Cakto o comprador vai para uma página da própria Cakto
-- (https://pay.cakto.com.br/{oferta}) e volta pelo webhook. Isso é melhor para
-- a privacidade e tira o SELAH do escopo PCI-DSS — deixamos de ver número de
-- cartão, CPF e telefone —, mas cria um problema: o checkout hospedado da
-- Cakto NÃO tem campo de metadata. Não há onde carimbar "esta compra é da
-- família X, plano Y".
--
-- O único parâmetro próprio que atravessa é `callback`, que volta no webhook.
-- Daí esta tabela: antes de mandar alguém para a Cakto, gravamos a intenção e
-- mandamos junto um token opaco. Quando o webhook chega, o token diz de quem
-- era a compra.
--
-- Por que um token aleatório em vez do próprio family_id na URL: a URL fica à
-- vista do comprador, do navegador dele e da Cakto. Um id interno ali seria
-- identificador do nosso banco exposto sem necessidade, e permitiria a alguém
-- forjar um `callback` apontando para a família de outra pessoa. O token é
-- aleatório, de uso único e só nós sabemos a que família corresponde.
-- ---------------------------------------------------------------------------

alter table public.subscriptions alter column provider set default 'cakto';
alter table public.payment_events alter column provider set default 'cakto';

-- ---------------------------------------------------------------------------
-- Id da OFERTA na Cakto — é ele que vai na URL do checkout, não o do produto.
-- `provider_product_id` (0008) continua guardando o id do produto; os dois
-- existem e são coisas diferentes na Cakto: um produto pode ter várias ofertas.
-- ---------------------------------------------------------------------------
alter table public.plans
  add column if not exists provider_offer_id text;

comment on column public.plans.provider_offer_id is
  'Id da oferta no provedor. Na Cakto é este id que compõe a URL do checkout hospedado (pay.cakto.com.br/{oferta}), e não o id do produto.';

-- ---------------------------------------------------------------------------
-- checkout_intents — a ponte entre o checkout hospedado e a nossa família
-- ---------------------------------------------------------------------------
create table if not exists public.checkout_intents (
  token text primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.plans(id),
  -- Preenchido quando o webhook consome a intenção. Uso único: uma segunda
  -- entrega do mesmo evento não refaz o trabalho.
  consumed_at timestamptz,
  provider_order_id text,
  created_at timestamptz not null default now()
);

create index if not exists checkout_intents_family_idx
  on public.checkout_intents(family_id, created_at desc);

-- Intenções não consumidas são lixo inofensivo (ninguém pagou), mas não devem
-- se acumular para sempre.
create index if not exists checkout_intents_pendentes_idx
  on public.checkout_intents(created_at)
  where consumed_at is null;

comment on table public.checkout_intents is
  'Liga uma ida ao checkout hospedado do provedor de volta à família e ao plano. O token viaja na URL como ?callback= e retorna no webhook. De uso único.';

comment on column public.checkout_intents.token is
  'Token opaco e aleatório. Nunca derivar de family_id ou user_id: ele é visível na URL do comprador.';

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.checkout_intents enable row level security;
alter table public.checkout_intents force row level security;

-- A família enxerga as próprias intenções (útil para a tela de assinatura
-- mostrar "aguardando confirmação"). Escrita é só do servidor.
drop policy if exists checkout_intents_select on public.checkout_intents;
create policy checkout_intents_select on public.checkout_intents
  for select using (family_id = public.current_family_id() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Privilégios
--
-- A tabela nasce com o que os default privileges concedem (0005 somou
-- select/insert/update/delete para `authenticated`; a 0010 tirou o excedente).
-- Mas gravar aqui é trabalho de servidor: quem cria a intenção é a rota de
-- checkout, com a chave de serviço. Deixar INSERT/UPDATE/DELETE na mão do
-- usuário logado permitiria que ele criasse uma intenção apontando para o
-- plano Premium e a consumisse — sem pagar.
--
-- Então o usuário logado só LÊ, e a política acima limita a leitura à própria
-- família.
-- ---------------------------------------------------------------------------
revoke all on public.checkout_intents from authenticated, anon;
grant select on public.checkout_intents to authenticated;
grant all on public.checkout_intents to service_role;
