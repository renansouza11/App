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
