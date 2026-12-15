-- =============================================================================
-- Stub local do ambiente Supabase — APENAS PARA TESTES
-- =============================================================================
-- Não execute isto contra um projeto Supabase. Lá, o schema `auth`, os papéis
-- e `auth.uid()` já existem e são gerenciados pela plataforma.
--
-- Este arquivo recria o mínimo necessário para que as migrations de
-- supabase/migrations rodem em um PostgreSQL vazio, de modo que o isolamento
-- entre famílias possa ser testado de verdade, sem rede e sem credenciais.
-- =============================================================================

create extension if not exists "pgcrypto";

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  end if;
end $$;

create schema if not exists auth;
grant usage on schema auth to anon, authenticated, service_role;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- No Supabase, auth.uid() lê o claim `sub` do JWT.
--
-- Duas origens são aceitas aqui: a configuração individual
-- `request.jwt.claim.sub`, que os testes definem para simular um login, e o
-- JSON `request.jwt.claims`, que é o que o PostgREST 12+ publica quando a
-- API REST roda de verdade contra este banco.
create or replace function auth.uid() returns uuid
language sql stable as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
  )::uuid
$$;

create or replace function auth.role() returns text
language sql stable as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    'anon'
  )
$$;
