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
