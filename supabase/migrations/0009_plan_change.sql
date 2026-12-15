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
