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
