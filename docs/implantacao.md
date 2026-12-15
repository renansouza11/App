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

Sem `GEMINI_API_KEY` e sem as chaves da Appmax o aplicativo sobe e funciona: a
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

## 3. Appmax (pagamentos e assinaturas)

> **Leia isto antes de prometer PIX recorrente.** A Appmax cobra PIX, boleto e
> cartão, mas **recorrência só existe no cartão de crédito**: as retentativas de
> renovação são de cartão e o endpoint de troca de forma de pagamento "troca
> apenas entre cartões de crédito". O primeiro pagamento até pode ser em PIX, a
> renovação não. O SELAH, por isso, cobra a assinatura no cartão.

### 3.1 Credenciais

1. No painel da Appmax, menu **API** (fica logo abaixo de "Aplicativos"), aba
   **Credenciais**. Peça credenciais de **merchant** — as de "app" devolvem 401
   nas rotas transacionais.
2. Copie `client_id` e `client_secret` → `APPMAX_CLIENT_ID` e
   `APPMAX_CLIENT_SECRET`. **O `client_secret` é mostrado uma única vez.**
3. Mantenha `APPMAX_ENV=sandbox` e `NEXT_PUBLIC_APPMAX_ENV=sandbox` até ter
   feito os testes de 3.5. Produção é só quando `APPMAX_ENV=production`.
4. Copie o **externalId** da loja → `NEXT_PUBLIC_APPMAX_EXTERNAL_ID`. Esse vai
   para o navegador de propósito: é o Appmax JS que usa.

A autenticação é OAuth2 `client_credentials`: o token vale 1 hora e **não há
refresh token**. O cliente em `src/lib/payments/appmax.ts` guarda o token em
memória com um minuto de folga e pede outro quando expira.

### 3.2 Webhook

1. Na página do app, seção **Configuration**, cadastre a URL:
   `https://SEU_DOMINIO/api/pagamentos/webhook`
2. Logo abaixo da URL, copie o **segredo** → `APPMAX_WEBHOOK_SECRET`. Também é
   mostrado uma única vez.
3. Conceda ao app as **permissões dos eventos** que você quer receber. A Appmax
   só entrega o evento se o app tiver a permissão correspondente — sem ela o
   evento simplesmente não chega, sem erro e sem aviso.

   Os eventos que esta rota trata:

   | Grupo | Eventos |
   |---|---|
   | Pagamento confirmado | `order_approved`, `order_paid`, `order_integrated`, `order_paid_by_pix`, `order_authorized`, `order_authorized_with_delay`, `payment_authorized_with_delay` |
   | Cobrança recusada | `payment_not_authorized`, `order_refused_by_risk` |
   | Dinheiro devolvido ou perdido | `order_refund`, `order_partial_refund`, `order_chargeback_lost` |
   | Assinatura | `subscription_created`, `subscription_charge_success`, `subscription_charge_failed`, `subscription_paused`, `subscription_resumed`, `subscription_cancelation` |

   `subscription_cancelation` tem um "l" só — é a grafia da documentação.

**Ao rotar o segredo**, ponha o novo primeiro e deixe os dois separados por
vírgula em `APPMAX_WEBHOOK_SECRET` por uns 20 minutos:
`APPMAX_WEBHOOK_SECRET=novo,antigo`. Reentregas de eventos anteriores continuam
assinadas com o segredo antigo, e a janela de reentrega vai até ~17 minutos.

### 3.3 Produtos, para a renovação automática funcionar

A criação de assinatura recorrente exige um produto do catálogo da Appmax
(`products: [{ product_id, quantity }]`) — o preço da renovação vem de lá, não
do nosso corpo de requisição. Então, **para cada plano pago**:

1. Cadastre um produto no painel da Appmax com o valor mensal do plano.
2. Grave o id dele na nossa tabela:

```sql
update public.plans set provider_product_id = 'ID_NA_APPMAX' where id = 'individual';
update public.plans set provider_product_id = 'ID_NA_APPMAX' where id = 'family';
update public.plans set provider_product_id = 'ID_NA_APPMAX' where id = 'premium';
```

Sem esse id a **primeira cobrança funciona e a recorrência não é criada**. Isso
não passa em silêncio: o webhook grava `billing_type` como
`CREDIT_CARD_SEM_RECORRENCIA`, registra o erro no log e notifica o assinante. Mas
o resultado prático é um cliente que paga uma vez e não renova — confira antes de
abrir ao público.

### 3.4 Como o fluxo funciona

Duas fases, porque na Appmax **"uma assinatura nasce de um pedido já aprovado"**:

**Fase 1 — checkout** (`POST /api/pagamentos/checkout`):

1. O navegador carrega o `appmax.min.js`, tokeniza o cartão e coleta o IP.
   Número, validade e CVV vão do navegador direto para a Appmax; o SELAH recebe
   só um token. É o que mantém o projeto fora do escopo PCI-DSS.
2. O servidor cria o cliente (`POST /v1/customers`), o pedido
   (`POST /v1/orders`) e **grava a linha em `subscriptions` como `pending`**.
3. Só então cobra (`POST /v1/payments/credit-card`).

A linha entra no banco antes da cobrança de propósito: o webhook pode chegar em
segundos e precisa achar a assinatura pelo `provider_order_id`. Se a gravação
falha, nada é cobrado.

Se o emissor pedir 3-D Secure, a resposta traz `challenge_url`; o assinante
conclui a autenticação e o resultado chega por webhook como qualquer outro.

**Fase 2 — confirmação** (webhook): ao receber um evento de pedido pago, a rota
relê o pedido na API, ativa a assinatura e **só aí** cria a recorrência
(`POST /v1/subscriptions`).

### 3.5 ⚠️ Confirme a unidade monetária antes de cobrar de alguém de verdade

**Este é o risco aberto mais importante da integração.** A documentação da Appmax
não declara a unidade de `unit_value`, `products_value`, `discount_value` e
`shipping_value` em `POST /v1/orders`. O que existe:

- `POST /v1/payment-link` declara **centavos** explicitamente ("o campo `value` é
  informado em centavos e o mínimo aceito é 500");
- os exemplos de `/v1/orders` usam inteiros (1350, 10050), compatíveis com
  centavos — mas a prosa da própria página fala em reais e **não bate com os
  próprios exemplos**;
- os exemplos de assinatura usam decimal (`"freight_value": 19.9`).

O código assume **centavos**, por ser a única unidade documentada na plataforma, e
concentra a conversão em `toAppmaxValue`, em `src/lib/payments/appmax.ts`. Se a
suposição estiver errada, um plano de R$14,90 vira R$1.490,00 ou R$0,15.

**Como confirmar, no sandbox:**

1. Faça um checkout do plano Individual (R$14,90) com o cartão de teste
   `4000000000000010`.
2. Consulte o pedido: `GET /v1/orders/{order_id}`.
3. Compare o `total`. Se vier `14.9`, está certo. Se vier `1490` e o painel
   mostrar R$1.490,00, troque `toAppmaxValue` para dividir por 100 — é o único
   lugar a mudar.

Até que isso esteja conferido, **não ponha `APPMAX_ENV=production`.**

### 3.6 Teste de ponta a ponta antes de abrir ao público

No sandbox, PIX e boleto são aprovados sozinhos cerca de 5 segundos depois de
gerados; o cartão depende do número usado. Cartões de teste:
`4000000000000010` aprova, `4000000000000002` recusa. Com CPF `40827365144` (ou
CNPJ `40827365000109`) o pedido **fica pendente** de propósito — serve para
testar o caminho de "aguardando".

1. **Unidade monetária** — o item 3.5. Faça este primeiro.
2. **Appmax JS** — se o checkout falhar com "não expôs um objeto conhecido no
   window" ou "não devolveu o IP da sessão", ajuste `resolveAppmax` em
   `src/lib/payments/appmax-browser.ts`. A documentação define os requisitos (o
   arquivo do script, o externalId, os nomes exatos dos campos, o retorno
   `{ token }`) mas não publica a assinatura exata do objeto global, então essa
   é a única função do projeto que depende disso.
3. **Aprovação** — assine com `4000000000000010` e confirme que
   `subscriptions.status` passa de `pending` para `active`, que
   `current_period_end` ficou um mês à frente e que apareceu uma linha em
   `payment_events` com `processed_at`.
4. **Recorrência** — confirme que `provider_subscription_id` foi preenchido. Se
   ficou nulo e `billing_type` virou `CREDIT_CARD_SEM_RECORRENCIA`, falta o
   `provider_product_id` do item 3.3.
5. **Recusa** — assine com `4000000000000002` e confirme que o acesso **não** é
   liberado.
6. **Idempotência** — reenvie a mesma notificação pelo painel e confirme que
   **nada muda**.
7. **Cancelamento** — cancele pelo aplicativo e confirme `status = canceled`.
   **Confirme também o formato da chamada**: `POST /v1/subscriptions/{id}/cancel`
   está deduzido do padrão da API; a documentação descreve o cancelamento pelos
   eventos (`subscription_cancelation`, com `origin` incluindo `api-v4`) mas não
   publica a rota. Se der 404, corrija `cancelSubscription` em
   `src/lib/payments/appmax.ts` — o cancelamento local continua funcionando de
   qualquer forma, então ninguém fica preso na assinatura.

### 3.7 O que a rota do webhook garante

- responde `GET` com `{ok: true}`, para você conferir a URL no navegador;
- **recusa `POST` com 401 se a assinatura HMAC não conferir.** A fórmula é
  `hex(HMAC-SHA256(segredo, corpo cru))`, conferida com comparação de tempo
  constante sobre o corpo exatamente como chegou;
- responde **503 se `APPMAX_WEBHOOK_SECRET` não estiver definido**, em vez de
  aceitar tudo. Um webhook sem verificação seria um endpoint público capaz de
  liberar acesso pago;
- devolve **502 sem marcar o evento como processado** quando a releitura do
  pedido falha ou o banco está indisponível. A Appmax reentrega 4 vezes (na
  hora, +10s, +100s, +1000s), e é melhor reprocessar depois do que decidir
  acesso sem saber o estado real — ou dar um pagamento por resolvido sem ter
  gravado nada;
- grava cada evento em `payment_events` com `event_id` único, nas chaves que a
  própria Appmax sugere (`order_id + event`; `event + subscription_id +
  order_id`), de modo que uma reentrega não libera acesso duas vezes;
- **relê o pedido na API antes de liberar acesso.** A assinatura HMAC prova que
  a mensagem é da Appmax, não que o estado atual do pedido ainda é aquele: a
  ordem de entrega dos eventos não é garantida e um estorno pode já ter
  acontecido;
- nunca encurta um período já concedido ao estender a renovação.

> **O acesso pago só é liberado pelo webhook.** A tela de checkout nunca promove
> a assinatura. Se o webhook não estiver configurado, o pagamento acontece no
> provedor e o acesso não é liberado — é o modo de falhar certo.

**Sobre o prazo de 5 segundos:** a Appmax espera 200 em até 5 segundos e sugere
responder antes de processar. Uma rota serverless não pode fazer isso com
garantia — a execução é encerrada junto com a resposta. Então processamos antes
de responder e mantemos o caminho curto. Se estourar, a reentrega resolve: tudo
aqui é idempotente, e a criação da recorrência é protegida pelo
`provider_subscription_id` já gravado.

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
   | `APPMAX_CLIENT_ID` | Appmax → API → Credenciais (merchant) | não | Production, Preview |
   | `APPMAX_CLIENT_SECRET` | idem; mostrado uma única vez | não | Production, Preview |
   | `APPMAX_ENV` | `sandbox` ou `production` | não | Production, Preview |
   | `APPMAX_WEBHOOK_SECRET` | página do app → Configuration | não; **sem ele o webhook responde 503** | Production, Preview |
   | `NEXT_PUBLIC_APPMAX_EXTERNAL_ID` | externalId da loja | não | todos |
   | `NEXT_PUBLIC_APPMAX_ENV` | `sandbox` ou `production`; igual a `APPMAX_ENV` | não | todos |

   Faltando as duas primeiras, toda rota redireciona para
   `/configuracao-necessaria` em vez de quebrar — é o modo de falhar certo, e
   serve de verificação de que as variáveis chegaram.
3. `NEXT_PUBLIC_SITE_URL` precisa bater com o domínio real, senão os links de
   confirmação de e-mail e o retorno do checkout apontam para o lugar errado.
4. Depois do primeiro deploy, volte ao Supabase e à Appmax e atualize as URLs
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
