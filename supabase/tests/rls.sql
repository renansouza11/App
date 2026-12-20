-- =============================================================================
-- Testes de isolamento — Row Level Security
-- =============================================================================
-- Cada verificação levanta exceção quando falha, então o script que roda este
-- arquivo com ON_ERROR_STOP sai com código diferente de zero se o isolamento
-- quebrar. Nenhum teste imprime "passou" sem ter de fato consultado o banco.
--
-- Executar com: scripts/test-rls.sh
-- =============================================================================

\set ON_ERROR_STOP on
\pset pager off

set client_min_messages = notice;

-- As verificações se anunciam por NOTICE (stderr); o resultado das consultas
-- em si não interessa, então vai para /dev/null para manter a saída legível.
\o /dev/null

create or replace function pg_temp.assert(condition boolean, label text)
returns void language plpgsql as $$
begin
  if condition then
    raise notice 'PASSOU  %', label;
  else
    raise exception 'FALHOU  %', label;
  end if;
end $$;

-- Ambiente limpo -------------------------------------------------------------
delete from public.prayer_entries;
delete from auth.users;

-- Dois cadastros independentes. O trigger on_auth_user_created deve criar
-- família, perfil, vínculo de membro, preferências e assinatura gratuita.
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@teste.selah',   '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@teste.selah', '{"full_name":"Bruno"}');

select pg_temp.assert((select count(*) from public.families) = 2,
  'cadastro cria uma família por usuário');
select pg_temp.assert((select count(*) from public.profiles) = 2,
  'cadastro cria um perfil por usuário');
select pg_temp.assert((select count(*) from public.family_members) = 2,
  'cadastro cria o vínculo de membro');
select pg_temp.assert(
  (select count(*) from public.subscriptions s
     join public.plans p on p.id = s.plan_id
    where p.tier = 'free' and s.status = 'active') = 2,
  'cadastro cria assinatura gratuita ativa');
select pg_temp.assert((select count(*) from public.families) = 2,
  'as duas famílias são distintas');

-- Um registro de oração privado para cada usuário.
insert into public.prayer_entries (user_id, family_id, title, body, category, kind, visibility)
select p.id, p.family_id, 'Registro da Ana', 'texto', 'outros', 'pedido', 'private'
from public.profiles p where p.email = 'ana@teste.selah';

insert into public.prayer_entries (user_id, family_id, title, body, category, kind, visibility)
select p.id, p.family_id, 'Registro do Bruno', 'texto', 'saude', 'pedido', 'private'
from public.profiles p where p.email = 'bruno@teste.selah';

-- === Como usuário autenticado ===============================================
begin;
set local role authenticated;
-- A identidade é declarada nos DOIS formatos de propósito.
-- O PostgREST 11 publicava cada claim em seu próprio GUC
-- (request.jwt.claim.sub); o 12 publica apenas o JSON inteiro em
-- request.jwt.claims, que é o que o auth.uid() de um projeto Supabase
-- real lê. Declarar os dois faz esta suíte valer igual no Postgres
-- local e no banco hospedado — sem isso, auth.uid() voltaria nulo no
-- Supabase e os testes de isolamento não exercitariam nada.
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select pg_temp.assert((select count(*) from public.prayer_entries) = 1,
  'Ana alcança apenas o próprio registro de oração');
select pg_temp.assert(
  (select title from public.prayer_entries) = 'Registro da Ana',
  'o registro alcançado por Ana é o dela');
select pg_temp.assert((select count(*) from public.profiles) = 1,
  'Ana não alcança perfis de outra família');
select pg_temp.assert((select count(*) from public.devotionals) > 0,
  'conteúdo publicado é legível por autenticado');
select pg_temp.assert((select count(*) from public.plans) = 4,
  'os quatro planos são legíveis por autenticado');
rollback;

begin;
set local role authenticated;
-- A identidade é declarada nos DOIS formatos de propósito.
-- O PostgREST 11 publicava cada claim em seu próprio GUC
-- (request.jwt.claim.sub); o 12 publica apenas o JSON inteiro em
-- request.jwt.claims, que é o que o auth.uid() de um projeto Supabase
-- real lê. Declarar os dois faz esta suíte valer igual no Postgres
-- local e no banco hospedado — sem isso, auth.uid() voltaria nulo no
-- Supabase e os testes de isolamento não exercitariam nada.
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

select pg_temp.assert((select count(*) from public.prayer_entries) = 1,
  'Bruno alcança apenas o próprio registro de oração');
select pg_temp.assert(
  not exists (select 1 from public.prayer_entries where title = 'Registro da Ana'),
  'Bruno não alcança o registro da Ana');

-- Forjar user_id deve ser recusado pela política de INSERT.
do $$
declare bloqueado boolean := false;
begin
  begin
    insert into public.prayer_entries (user_id, family_id, title, body, category, kind)
    values ('11111111-1111-1111-1111-111111111111',
            (select family_id from public.profiles where id = auth.uid()),
            'forjado', 'x', 'outros', 'pedido');
  exception when others then
    bloqueado := true;
  end;
  if not bloqueado then
    raise exception 'FALHOU  inserção com user_id forjado foi aceita';
  end if;
  raise notice 'PASSOU  inserção com user_id forjado é recusada';
end $$;

-- Apagar registro alheio não deve afetar linha nenhuma.
with removidos as (
  delete from public.prayer_entries where title = 'Registro da Ana' returning 1
)
select pg_temp.assert((select count(*) from removidos) = 0,
  'Bruno não consegue apagar o registro da Ana');
rollback;

-- === Como visitante não autenticado =========================================
begin;
set local role anon;
do $$
declare bloqueado boolean := false;
begin
  begin
    perform count(*) from public.prayer_entries;
  exception when others then bloqueado := true;
  end;
  if not bloqueado then raise exception 'FALHOU  anon alcançou prayer_entries'; end if;
  raise notice 'PASSOU  anon não alcança prayer_entries';
end $$;
do $$
declare bloqueado boolean := false;
begin
  begin
    perform count(*) from public.profiles;
  exception when others then bloqueado := true;
  end;
  if not bloqueado then raise exception 'FALHOU  anon alcançou profiles'; end if;
  raise notice 'PASSOU  anon não alcança profiles';
end $$;
select pg_temp.assert((select count(*) from public.plans) = 4,
  'anon lê a tabela de planos (página pública de preços)');
rollback;

-- === TRUNCATE não passa por RLS =============================================
-- DELETE é filtrado pelas políticas; TRUNCATE não é — o PostgreSQL confere
-- apenas o privilégio de tabela. Um projeto Supabase concede `arwdDxtm` a
-- `authenticated` por default privileges, o que incluía TRUNCATE em
-- prayer_entries até a 0010 retirá-lo. Sem esta verificação a regressão
-- voltaria em silêncio: nada no aplicativo chama TRUNCATE, então só o banco
-- denuncia.
begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
do $$
declare bloqueado boolean := false;
begin
  begin
    execute 'truncate table public.prayer_entries';
  exception when others then bloqueado := true;
  end;
  if not bloqueado then
    raise exception 'FALHOU  authenticated conseguiu truncar o diário de oração';
  end if;
  raise notice 'PASSOU  authenticated NÃO pode truncar o diário de oração';
end $$;
rollback;

-- === checkout_intents — a intenção não pode ser forjada ======================
-- O checkout hospedado da Cakto não tem metadata, então a ligação entre o
-- pagamento e a família é uma linha desta tabela, criada pelo servidor. Se o
-- usuário logado pudesse inserir ou alterar uma linha aqui, ele criaria uma
-- intenção para o plano Premium e a teria confirmada sem pagar nada. A trava
-- não é a política de RLS: é a ausência do privilégio de tabela (0012).
begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
do $$
declare bloqueado boolean := false; fam uuid;
begin
  select family_id into fam from public.profiles where id = auth.uid();
  begin
    insert into public.checkout_intents (token, family_id, user_id, plan_id)
    values ('forjado', fam, auth.uid(), 'premium');
  exception when others then bloqueado := true;
  end;
  if not bloqueado then
    raise exception 'FALHOU  usuário logado conseguiu criar uma intenção de checkout';
  end if;
  raise notice 'PASSOU  usuário logado NÃO cria intenção de checkout';
end $$;
rollback;

-- A leitura das próprias intenções continua permitida (tela de assinatura).
begin;
set local role service_role;
insert into public.checkout_intents (token, family_id, user_id, plan_id)
select 'tok-teste-ana', p.family_id, p.id, 'premium'
  from public.profiles p where p.id = '11111111-1111-1111-1111-111111111111';
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select pg_temp.assert((select count(*) from public.checkout_intents) = 1,
  'Ana lê a própria intenção de checkout');
rollback;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select pg_temp.assert((select count(*) from public.checkout_intents) = 0,
  'Bruno não alcança a intenção de checkout da Ana');
rollback;

begin;
set local role service_role;
delete from public.checkout_intents;
commit;

-- === Como service_role (servidor / painel administrativo) ===================
-- service_role tem BYPASSRLS. O que o impede de ler o diário de oração é a
-- ausência do privilégio de tabela, concedida em 0005_grants.sql.
begin;
set local role service_role;
select pg_temp.assert((select count(*) from public.profiles) = 2,
  'service_role enxerga todos os perfis (necessário ao painel)');
do $$
declare bloqueado boolean := false;
begin
  begin
    perform count(*) from public.prayer_entries;
  exception when others then bloqueado := true;
  end;
  if not bloqueado then
    raise exception 'FALHOU  service_role alcançou o diário de oração';
  end if;
  raise notice 'PASSOU  service_role NÃO alcança o diário de oração';
end $$;
rollback;

-- === Troca de plano com assinatura ativa =====================================
-- O índice subscriptions_one_live_per_family garante uma assinatura viva por
-- família. Estes testes fixam as duas consequências disso: inserir uma segunda
-- linha viva é recusado (era o bug do botão "Mudar para este plano"), e a troca
-- cabe na própria linha viva via pending_plan_id.
do $$
declare
  fam uuid;
  usr uuid := '11111111-1111-1111-1111-111111111111';
  recusado boolean := false;
begin
  select family_id into fam from public.profiles where id = usr;

  -- A assinatura gratuita criada no cadastro vira uma assinatura paga ativa.
  update public.subscriptions
     set plan_id = 'individual', status = 'active', provider = 'cakto',
         provider_order_id = '1001', provider_subscription_id = '2001'
   where family_id = fam;

  -- Inserir uma segunda linha viva para a mesma família tem de ser recusado.
  begin
    insert into public.subscriptions (family_id, user_id, plan_id, status, provider)
    values (fam, usr, 'family', 'pending', 'cakto');
  exception when unique_violation then recusado := true;
  end;

  if not recusado then
    raise exception 'FALHOU  o banco aceitou duas assinaturas vivas para a mesma família';
  end if;
  raise notice 'PASSOU  duas assinaturas vivas por família são recusadas';

  -- O caminho usado pela rota de checkout: a troca fica na linha viva.
  update public.subscriptions
     set pending_plan_id = 'family', provider_order_id = '1002'
   where family_id = fam;

  if (select count(*) from public.subscriptions
       where family_id = fam and plan_id = 'individual'
         and status = 'active' and pending_plan_id = 'family') <> 1 then
    raise exception 'FALHOU  a troca de plano não coube na assinatura viva';
  end if;
  raise notice 'PASSOU  troca de plano cabe na assinatura viva (plano atual preservado)';

  -- O que o webhook faz quando a cobrança da troca é confirmada.
  update public.subscriptions
     set plan_id = pending_plan_id, pending_plan_id = null
   where family_id = fam and pending_plan_id is not null;

  if (select count(*) from public.subscriptions
       where family_id = fam and plan_id = 'family'
         and status = 'active' and pending_plan_id is null) <> 1 then
    raise exception 'FALHOU  a troca confirmada não promoveu o plano';
  end if;
  raise notice 'PASSOU  troca confirmada promove o plano e limpa o destino';

  -- pending_plan_id só aceita plano existente.
  recusado := false;
  begin
    update public.subscriptions set pending_plan_id = 'inexistente' where family_id = fam;
  exception when foreign_key_violation then recusado := true;
  end;
  if not recusado then
    raise exception 'FALHOU  pending_plan_id aceitou um plano inexistente';
  end if;
  raise notice 'PASSOU  pending_plan_id recusa plano inexistente';
end $$;

\o

-- Limpeza --------------------------------------------------------------------
\o /dev/null
delete from public.prayer_entries;
delete from auth.users;
\o

\echo ''
\echo 'Todos os testes de isolamento passaram.'
