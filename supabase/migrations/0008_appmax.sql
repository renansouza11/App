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
