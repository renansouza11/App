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
