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
