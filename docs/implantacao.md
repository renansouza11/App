# Implantação

Ordem recomendada: banco → autenticação → IA → pagamentos → publicação.
Cada etapa pode ser validada antes da seguinte.

## Caminho curto (primeiro deploy)

Três coisas, nesta ordem. Leva uns 15 minutos.

1. **Banco.** Crie um projeto em supabase.com, abra **SQL Editor → New query**,
   cole o conteúdo de [`supabase/setup.sql`](../supabase/setup.sql) inteiro e
   rode. É o arquivo único com todas as migrations na ordem certa.
2. **Publicação.** Importe o repositório em
   <https://vercel.com/new> (ele aparece como `renansouza11/App`; o branch de
   produção é `claude/great-noether-9q5cfj`). Antes de clicar em **Deploy**,
   abra **Environment Variables** e cole as quatro variáveis da tabela da
   seção 4.
3. **Volta.** Com a URL em mãos, volte ao Supabase (**Authentication → URL
   Configuration**) e ajuste Site URL e Redirect URL, e corrija
   `NEXT_PUBLIC_SITE_URL` na Vercel.

Sem `GEMINI_API_KEY` e sem as chaves da Cakto o aplicativo sobe e funciona: a
geração por IA responde 503 com aviso na tela, e a assinatura paga fica
indisponível. Nada é simulado. Configure-os depois, nas seções 2 e 3.

> A chave `service_role` ignora o RLS por definição. Cole-a direto no painel
> da Vercel, marcada como **Sensitive**, e em nenhum outro lugar — nem em
> conversa, nem em arquivo versionado.

---

## 1. Supabase

1. Crie um projeto em supabase.com e anote a região (prefira São Paulo).
2. Em **Project Settings → API**, copie:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` → `SUPABASE_SERVICE_ROLE_KEY`
3. No **SQL Editor**, cole e rode [`supabase/setup.sql`](../supabase/setup.sql)
   — é a concatenação das migrations na ordem correta, numa execução só. Se
   preferir acompanhar etapa por etapa, rode os arquivos de
   `supabase/migrations/` em ordem numérica: a ordem importa, porque `0002`
   depende das tabelas de `0001` e `0005` dos papéis.

   Ao final, o banco tem 4 planos, 8 devocionais e 40 políticas de RLS:

   ```sql
   select count(*) from public.plans;      -- 4
   select count(*) from public.devotionals; -- 8
   select count(*) from pg_policies where schemaname = 'public'; -- 40
   ```

   `supabase/setup.sql` é gerado por `npm run db:bundle`. Depois de criar
   qualquer migration nova, rode esse comando e versione o resultado.
4. Em **Authentication → URL Configuration**, defina:
   - Site URL: a URL pública da aplicação
   - Redirect URLs: `https://SEU_DOMINIO/auth/callback`
5. Em **Authentication → Providers → Email**, mantenha a confirmação de
   e-mail ligada.

> A chave `service_role` ignora RLS. Ela só pode existir no servidor. Nunca a
> coloque em variável com prefixo `NEXT_PUBLIC_`.

### Criar o primeiro administrador

O painel administrativo exige um registro em `admin_users`. Depois de criar
sua conta pelo aplicativo:

```sql
insert into public.admin_users (user_id, role)
select id, 'admin' from auth.users where email = 'voce@exemplo.com';
```

### Conteúdo bíblico

`0004_seed_content.sql` usa textos de edição em domínio público. **Confirme a
situação de direitos antes do lançamento comercial.** Trocar a edição é um
`UPDATE` na coluna `scripture_text`; nenhuma alteração de código é necessária.

---

## 2. Gemini

1. Gere uma chave em aistudio.google.com → `GEMINI_API_KEY`.
2. `GEMINI_MODEL` é opcional; sem ele, o padrão definido em
   `src/lib/ai/gemini.ts` é usado.
3. Sem a chave, `/api/ai/gerar` responde 503 e a tela `/app/criar` exibe que o
   recurso não está configurado. Nenhuma resposta é simulada.

Cotas mensais por plano vivem na coluna `plans.ai_monthly_quota` e são
verificadas no servidor antes de cada chamada.

---

## 3. Cakto (pagamentos e assinaturas)

> **Leia isto antes de qualquer coisa: a Cakto não tem ambiente de testes.**
> Não existe sandbox na API pública. Toda cobrança feita com estas credenciais é
> dinheiro real, no cartão de uma pessoa real. Foi por causa disso que o SELAH
> usa **checkout hospedado** — a página de pagamento é da Cakto, e o pouco que
> podemos exercitar sem cobrar ninguém (criar produto, conferir link, receber
> webhook) é exatamente o que podemos conferir.

O que o checkout hospedado muda, em uma frase: **o SELAH deixou de ver cartão,
CPF e telefone.** O assinante clica em "Assinar", é levado para
`pay.cakto.com.br/{oferta}` e informa tudo lá. Isso tira o projeto do escopo
PCI-DSS e atende a regra de não pedir dado pessoal desnecessário.

### 3.1 Credenciais

1. No painel da Cakto: **Integrações → API pública → criar aplicação**.
2. Copie `client_id` e `client_secret` → `CAKTO_CLIENT_ID` e
   `CAKTO_CLIENT_SECRET`. **O `client_secret` é mostrado uma única vez.**
3. Marque os escopos de recurso — `products`, `offers`, `orders`,
   `subscriptions`, `webhooks` — **e os dois níveis, `read` E `write`**.

   `read` e `write` são **níveis à parte**, somados aos escopos de recurso.
   Marcar `products` não inclui nenhum dos dois, e marcar `write` não inclui
   `read`. Conferido contra a API em 2026-12-20, nas duas direções:

   ```json
   // com os cinco escopos de recurso, sem write → POST /products/
   {"detail":"Falta para esta ação: nível de acesso Escrita (write).",
    "required_scopes":["products","write"],"code":"insufficient_scope"}

   // depois de marcar write e desmarcar read → GET /offers/
   {"detail":"Falta para esta ação: nível de acesso Leitura (read).",
    "required_scopes":["offers","read"],"code":"insufficient_scope"}
   ```

   `npm run cakto:preparar` confere os escopos antes de criar qualquer coisa e
   diz qual falta.

   **Do que o aplicativo em produção precisa:** `subscriptions` + `write`, e só.
   É o cancelamento (`POST /subscriptions/{id}/cancel`). O checkout monta uma
   URL e grava no banco, e o webhook recebe — nenhum dos dois chama a API. O
   resto (`products`, `offers`, `read`) serve ao script de preparação.

A autenticação é OAuth2 `client_credentials`. O token vale **10 horas**
(`expires_in: 36000`) e **não existe endpoint de renovação**: pede-se outro. O
cliente em `src/lib/payments/cakto.ts` guarda o token em memória com cinco
minutos de folga e, se ainda assim levar 401, pede um novo e repete a chamada
uma vez.

### 3.2 Produtos e ofertas — o link de pagamento

**Não existe endpoint de "criar checkout" na Cakto.** O link de pagamento é a
oferta de um produto: `https://pay.cakto.com.br/{id_da_oferta}`. Criar um
produto gera a oferta padrão dele.

Então cada plano pago precisa de um produto lá e do id da oferta aqui, na coluna
`plans.provider_offer_id`. O script faz isso:

```bash
npm run cakto:preparar              # ensaio: mostra o que faria, não cria nada
npm run cakto:preparar -- --aplicar # cria de verdade na conta da Cakto
```

Ele pula planos que já têm `provider_offer_id`, então rodar de novo não duplica
produto. Se preferir cadastrar pelo painel, grave os ids à mão:

```sql
update public.plans set provider_offer_id = 'ID_DA_OFERTA' where id = 'individual';
update public.plans set provider_offer_id = 'ID_DA_OFERTA' where id = 'family';
update public.plans set provider_offer_id = 'ID_DA_OFERTA' where id = 'premium';
```

Sem esse id, o botão "Assinar" responde **503 `offer_not_linked`** e diz que o
plano ainda não está disponível — em vez de mandar a pessoa para uma página
quebrada.

**Conferido contra a API real** (a documentação não deixa isto claro):

- o id da oferta é um **slug curto**, tipo `5qrgoj2`, não um UUID. O id do
  produto é que é UUID. Quem compõe a URL do checkout é o slug da oferta, e ele
  já vem na resposta da criação do produto;
- um produto pode ter **várias ofertas**, uma delas marcada `default: true`. É
  a `default` que o script pega;
- nas respostas de leitura o `price` volta como **número** (`29.9`), enquanto o
  envio é string decimal (`"29.90"`). `centsFromCakto` aceita as duas formas de
  propósito;
- **`type: "subscription"` basta para a recorrência mensal.** Os três produtos
  do SELAH foram criados assim e a oferta saiu com `recurrence_period: 30`,
  `quantity_recurrences: -1` (indefinida), `trial_days: 0`, `max_retries: 3` e
  `retry_interval: 1`. Ou seja: renovação a cada 30 dias, sem fim, e uma
  renovação recusada é retentada 3 vezes, de um em um dia — é essa a janela em
  que a assinatura fica `past_due` antes de a Cakto desistir;
- o preço em reais como string decimal está certo: a página de checkout mostra
  **R$ 14,90 / mês**, não R$ 1.490,00.

**Depois do deploy**, com `NEXT_PUBLIC_SITE_URL` já apontando para o domínio
real, corrija a página de vendas dos três produtos de uma vez:

```bash
npm run cakto:preparar -- --atualizar-salespage
```

Ele usa `plans.provider_product_id` (o UUID do produto), não o slug da oferta.

> **Se a conta da Cakto for compartilhada com outro negócio**, escope o webhook
> do SELAH aos produtos do SELAH (campo `products` no cadastro do webhook).
> Sem isso, esta rota recebe os eventos dos outros produtos da conta — ela os
> registra e não libera acesso a ninguém, o que é o comportamento certo, mas
> enche `payment_events` de evento alheio.

> **Confira o preço no painel da Cakto antes de divulgar qualquer link.** A API
> recebe valores em **reais, como string decimal** (`"14.90"`), não em centavos.
> A conversão está concentrada em `toCaktoAmount`. Como não há sandbox, a
> primeira conferência é visual: abra a oferta e veja se diz R$ 14,90.

### 3.3 Webhook

1. No painel: **Integrações → Webhooks → cadastrar URL**
   `https://SEU_DOMINIO/api/pagamentos/webhook`
2. Copie o **segredo** gerado → `CAKTO_WEBHOOK_SECRET`.
3. Marque os eventos. Os que esta rota trata:

   | Grupo | Eventos |
   |---|---|
   | Libera acesso | `purchase_approved`, `subscription_created`, `subscription_renewed`, `subscription_late_recovered`, `subscription_resumed` |
   | Cobrança em falta | `purchase_refused`, `subscription_renewal_refused`, `subscription_late`, `subscription_paused` |
   | Fim do vínculo | `subscription_canceled` |
   | Dinheiro de volta | `refund`, `chargeback` |
   | Só auditoria | `subscription_renewal_pending`, `pix_gerado`, `boleto_gerado`, `pix_expirado`, `refund_requested`, `dispute_defense_requested`, `checkout_abandonment` |

   `subscription_paused` entra como `past_due`: o enum
   `subscription_status` não tem `paused`, e `past_due` é a leitura honesta —
   assinatura viva, cobrança pendente, acesso do período já pago preservado.

**Ao rotar o segredo**, ponha o novo primeiro e deixe os dois separados por
vírgula por cerca de uma hora: `CAKTO_WEBHOOK_SECRET=novo,antigo`. Reenvios
manuais de eventos antigos vêm assinados com o anterior.

### 3.4 Como o fluxo funciona

**Ida** (`POST /api/pagamentos/checkout`):

1. A rota confere a sessão, acha o plano e o `provider_offer_id`.
2. Gera um **token aleatório**, grava uma linha em `checkout_intents`
   (família, usuário, plano) e devolve
   `https://pay.cakto.com.br/{oferta}?callback={token}`.
3. O navegador navega para lá. **Nenhuma linha em `subscriptions` é criada
   nesta etapa** — ninguém pagou nada ainda.

Por que o token: o checkout hospedado da Cakto **não tem campo de metadata**. O
único parâmetro próprio que atravessa é `callback`, e ele volta no webhook. O
token é aleatório, e não o `family_id`, porque a URL fica à vista do comprador e
da Cakto; um id interno ali permitiria forjar um `callback` apontando para a
família de outra pessoa.

**Volta** (webhook): a Cakto confirma a cobrança, a rota acha a intenção pelo
token, cria ou atualiza a assinatura como `active` e marca a intenção como
consumida. Renovações não têm `callback` — são resolvidas pelo
`provider_subscription_id` ou pelo `provider_order_id` já gravados.

### 3.5 O que a rota do webhook garante

- responde `GET` com `{ok: true}`, para conferir a URL no navegador;
- **recusa `POST` com 401 se a assinatura HMAC não conferir.** A fórmula é
  `HMAC-SHA256(segredo, "{timestamp}.{corpo cru}")`, comparada em tempo
  constante com `X-Cakto-Signature: v1=<hex>`, com tolerância de 5 minutos sobre
  `X-Cakto-Timestamp`;
- **ignora o campo `secret` do corpo.** Ele vem no payload, mas conferir o corpo
  contra si mesmo não prova origem nenhuma — quem forja o corpo forja o campo;
- responde **503 se `CAKTO_WEBHOOK_SECRET` não estiver definido**, em vez de
  aceitar tudo;
- **não guarda os dados pessoais do comprador.** Antes de gravar em
  `payment_events`, remove o `secret` (é credencial) e o bloco `customer` (nome,
  e-mail, CPF, telefone), guardando só um id. Esses dados ficam no painel da
  Cakto, que é a fonte;
- grava cada evento com `event_id = cakto:{evento}:{data.id}` e **só marca
  `processed_at` no fim**, depois do efeito;
- nunca encurta um período já concedido.

> **O acesso pago só é liberado pelo webhook.** A tela nunca promove a
> assinatura. Sem webhook configurado, o pagamento acontece na Cakto e o acesso
> não é liberado — é o modo de falhar certo.

**Sobre a reentrega — leia com atenção:** a Cakto **não reentrega uma resposta
não-2xx**. A retentativa automática (até 5 vezes: 5s, 1min, 2min30s, 6min,
30min) só acontece quando a entrega falha **antes da resposta** — rede ou
timeout. Um 500 nosso é uma confirmação de pagamento perdida até alguém reenviar
à mão pelo painel (`POST /public_api/webhook/event_resend/{id}/`).

Duas consequências, ambas no código:

1. `processed_at` fica nulo quando o processamento falha, de propósito — assim o
   reenvio manual **reprocessa** em vez de ser descartado como repetido;
2. o caminho é curto e sem chamada de rede: a Cakto corta a conexão em **8
   segundos**.

### 3.6 Roteiro de conferência (sem sandbox, com cuidado)

Não há como testar cobrança sem cobrar. O roteiro abaixo gasta o mínimo:

1. **Credenciais** — `npm run cakto:preparar` (ensaio). Se autenticar e listar
   os planos, `client_id`/`client_secret` e escopos estão certos.
2. **Produtos** — `npm run cakto:preparar -- --aplicar`. Abra cada link no
   painel e **confira o preço**: R$ 14,90, R$ 24,90, R$ 34,90.
3. **Webhook, antes de qualquer cobrança** — abra
   `https://SEU_DOMINIO/api/pagamentos/webhook` no navegador: deve responder
   `{"ok":true,"provider":"cakto","segredoConfigurado":true}`. Se
   `segredoConfigurado` for `false`, falta `CAKTO_WEBHOOK_SECRET` e **nenhum
   pagamento será confirmado**.
4. **Uma assinatura de verdade, a mais barata** — assine o plano Individual
   (R$ 14,90) com um cartão seu. Confirme, no banco:
   - `checkout_intents` ganhou uma linha e depois ficou com `consumed_at`;
   - `subscriptions` tem uma linha `active`, com `provider_subscription_id`
     preenchido e `current_period_end` um mês à frente;
   - `payment_events` tem a linha com `processed_at` — e **sem** nome, e-mail ou
     CPF dentro de `payload`.
5. **Idempotência** — reenvie o mesmo evento pelo painel e confirme que nada
   muda.
6. **Cancelamento** — cancele pelo aplicativo. Confirme `status = canceled` no
   banco, que a assinatura sumiu da Cakto, e que o acesso **continua** até
   `current_period_end` (é o que a tela promete).
7. **Estorno** — peça o estorno dessa cobrança no painel da Cakto. Confirme que
   o acesso cai na hora, porque o período deixou de estar pago.

> Alterar o **plano de uma assinatura já existente** não é suportado pela API
> pública da Cakto. A troca de plano no SELAH, por isso, passa por um novo
> checkout.
>
> O **produto**, esse sim, é editável: `PATCH /products/{id}/` responde 200 —
> conferido. (`PUT` no mesmo endereço devolve 400 pedindo o corpo inteiro:
> `name`, `description` e `prices`.) É o que permite corrigir a página de
> vendas depois do deploy com um comando, em vez de três edições no painel.

## 4. Vercel

1. Importe o repositório em <https://vercel.com/new>. O projeto é detectado
   como Next.js; não é preciso mudar build command nem output directory. O
   branch de produção é `claude/great-noether-9q5cfj`.
2. Cadastre as variáveis em **Settings → Environment Variables** (ou já na
   tela de importação). As que não têm prefixo `NEXT_PUBLIC_` ficam apenas em
   Production e Preview e devem ser marcadas como **Sensitive**.

   | Variável | Onde achar | Obrigatória | Ambientes |
   |---|---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL | sim | todos |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API → anon public | sim | todos |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → service_role | sim | Production, Preview |
   | `NEXT_PUBLIC_SITE_URL` | a URL pública do deploy | sim | todos |
   | `GEMINI_API_KEY` | aistudio.google.com/apikey | não | Production, Preview |
   | `GEMINI_MODEL` | opcional; padrão `gemini-2.0-flash` | não | Production, Preview |
   | `CAKTO_CLIENT_ID` | Cakto → Integrações → API pública | não | Production, Preview |
   | `CAKTO_CLIENT_SECRET` | idem; mostrado uma única vez | não | Production, Preview |
   | `CAKTO_WEBHOOK_SECRET` | Cakto → Integrações → Webhooks | não; **sem ele o webhook responde 503** | Production, Preview |
   | `CAKTO_WEBHOOK_TOLERANCE_SECONDS` | opcional; padrão 300 | não | Production, Preview |

   Não há variável pública de pagamento: com checkout hospedado, o navegador
   não fala com a processadora.

   Faltando as duas primeiras, toda rota redireciona para
   `/configuracao-necessaria` em vez de quebrar — é o modo de falhar certo, e
   serve de verificação de que as variáveis chegaram.
3. `NEXT_PUBLIC_SITE_URL` precisa bater com o domínio real, senão os links de
   confirmação de e-mail e o retorno do checkout apontam para o lugar errado.
4. Depois do primeiro deploy, volte ao Supabase e à Cakto e atualize as URLs
   de callback e de webhook para o domínio definitivo.

---

## 5. Antes de cobrar do primeiro cliente

- [ ] Termos de uso e política de privacidade revisados por advogado, com os
      campos entre colchetes preenchidos
- [ ] Situação de direitos da edição bíblica confirmada
- [ ] Fotografias substituídas por imagens licenciadas com autorização de uso
      de imagem (as atuais são do Unsplash, servidas de `public/img/`)
- [ ] Encarregado de dados (DPO) definido e e-mail publicado
- [ ] Fluxo de pagamento testado no sandbox, incluindo reentrega de webhook
- [ ] `npm run test:db` passando
- [ ] Primeiro administrador criado em `admin_users`
