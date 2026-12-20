-- ---------------------------------------------------------------------------
-- 0012 — Cakto como provedor de pagamentos, com checkout hospedado
-- ---------------------------------------------------------------------------
-- A troca de provedor em si não mexe em estrutura: as colunas de pagamento são
-- agnósticas desde a 0001. O que muda o desenho é o MODELO de checkout.
--
-- Antes o cartão era tokenizado no nosso formulário e a cobrança partia do
-- nosso servidor, então sabíamos de quem era o pagamento porque nós o
-- iniciávamos. Na Cakto o comprador vai para uma página da própria Cakto
-- (https://pay.cakto.com.br/{oferta}) e volta pelo webhook. Isso é melhor para
-- a privacidade e tira o SELAH do escopo PCI-DSS — deixamos de ver número de
-- cartão, CPF e telefone —, mas cria um problema: o checkout hospedado da
-- Cakto NÃO tem campo de metadata. Não há onde carimbar "esta compra é da
-- família X, plano Y".
--
-- O único parâmetro próprio que atravessa é `callback`, que volta no webhook.
-- Daí esta tabela: antes de mandar alguém para a Cakto, gravamos a intenção e
-- mandamos junto um token opaco. Quando o webhook chega, o token diz de quem
-- era a compra.
--
-- Por que um token aleatório em vez do próprio family_id na URL: a URL fica à
-- vista do comprador, do navegador dele e da Cakto. Um id interno ali seria
-- identificador do nosso banco exposto sem necessidade, e permitiria a alguém
-- forjar um `callback` apontando para a família de outra pessoa. O token é
-- aleatório, de uso único e só nós sabemos a que família corresponde.
-- ---------------------------------------------------------------------------

alter table public.subscriptions alter column provider set default 'cakto';
alter table public.payment_events alter column provider set default 'cakto';

-- ---------------------------------------------------------------------------
-- Id da OFERTA na Cakto — é ele que vai na URL do checkout, não o do produto.
-- `provider_product_id` (0008) continua guardando o id do produto; os dois
-- existem e são coisas diferentes na Cakto: um produto pode ter várias ofertas.
-- ---------------------------------------------------------------------------
alter table public.plans
  add column if not exists provider_offer_id text;

comment on column public.plans.provider_offer_id is
  'Id da oferta no provedor. Na Cakto é este id que compõe a URL do checkout hospedado (pay.cakto.com.br/{oferta}), e não o id do produto.';

-- ---------------------------------------------------------------------------
-- checkout_intents — a ponte entre o checkout hospedado e a nossa família
-- ---------------------------------------------------------------------------
create table if not exists public.checkout_intents (
  token text primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.plans(id),
  -- Preenchido quando o webhook consome a intenção. Uso único: uma segunda
  -- entrega do mesmo evento não refaz o trabalho.
  consumed_at timestamptz,
  provider_order_id text,
  created_at timestamptz not null default now()
);

create index if not exists checkout_intents_family_idx
  on public.checkout_intents(family_id, created_at desc);

-- Intenções não consumidas são lixo inofensivo (ninguém pagou), mas não devem
-- se acumular para sempre.
create index if not exists checkout_intents_pendentes_idx
  on public.checkout_intents(created_at)
  where consumed_at is null;

comment on table public.checkout_intents is
  'Liga uma ida ao checkout hospedado do provedor de volta à família e ao plano. O token viaja na URL como ?callback= e retorna no webhook. De uso único.';

comment on column public.checkout_intents.token is
  'Token opaco e aleatório. Nunca derivar de family_id ou user_id: ele é visível na URL do comprador.';

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.checkout_intents enable row level security;
alter table public.checkout_intents force row level security;

-- A família enxerga as próprias intenções (útil para a tela de assinatura
-- mostrar "aguardando confirmação"). Escrita é só do servidor.
drop policy if exists checkout_intents_select on public.checkout_intents;
create policy checkout_intents_select on public.checkout_intents
  for select using (family_id = public.current_family_id() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Privilégios
--
-- A tabela nasce com o que os default privileges concedem (0005 somou
-- select/insert/update/delete para `authenticated`; a 0010 tirou o excedente).
-- Mas gravar aqui é trabalho de servidor: quem cria a intenção é a rota de
-- checkout, com a chave de serviço. Deixar INSERT/UPDATE/DELETE na mão do
-- usuário logado permitiria que ele criasse uma intenção apontando para o
-- plano Premium e a consumisse — sem pagar.
--
-- Então o usuário logado só LÊ, e a política acima limita a leitura à própria
-- família.
-- ---------------------------------------------------------------------------
revoke all on public.checkout_intents from authenticated, anon;
grant select on public.checkout_intents to authenticated;
grant all on public.checkout_intents to service_role;
