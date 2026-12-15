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
