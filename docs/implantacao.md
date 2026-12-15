# Implantação

Ordem recomendada: banco → autenticação → IA → pagamentos → publicação.
Cada etapa pode ser validada antes da seguinte.

## Caminho curto (primeiro deploy)

Três coisas, nesta ordem. Leva uns 15 minutos.

1. **Banco.** Crie um projeto em supabase.com, abra **SQL Editor → New query**,
   cole o conteúdo de [`supabase/setup.sql`](../supabase/setup.sql) inteiro e
   rode. É o arquivo único com as cinco migrations na ordem certa.
2. **Publicação.** Importe o repositório em
   <https://vercel.com/new> (ele aparece como `renansouza11/App`; o branch de
   produção é `claude/great-noether-9q5cfj`). Antes de clicar em **Deploy**,
   abra **Environment Variables** e cole as quatro variáveis da tabela da
   seção 4.
3. **Volta.** Com a URL em mãos, volte ao Supabase (**Authentication → URL
   Configuration**) e ajuste Site URL e Redirect URL, e corrija
   `NEXT_PUBLIC_SITE_URL` na Vercel.

Sem `GEMINI_API_KEY` e sem as chaves do Asaas o aplicativo sobe e funciona: a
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

## 3. Asaas

1. Comece pelo sandbox: `ASAAS_API_URL=https://api-sandbox.asaas.com/v3`.
2. Gere a chave de API → `ASAAS_API_KEY`.
3. Escolha um segredo forte para `ASAAS_WEBHOOK_TOKEN`.
4. No painel do Asaas, em **Integrações → Webhooks**, cadastre:
   - URL: `https://SEU_DOMINIO/api/pagamentos/webhook`
   - Token de autenticação: o mesmo valor de `ASAAS_WEBHOOK_TOKEN`
   - Eventos: pagamentos (confirmado, recebido, vencido, estornado) e
     assinaturas (criada, atualizada, excluída)

A rota de webhook:

- responde `GET` com `{ok: true}`, o que o Asaas usa para validar a URL;
- recusa `POST` sem o header `asaas-access-token` correto (401);
- responde 503 se `ASAAS_WEBHOOK_TOKEN` não estiver configurado, em vez de
  aceitar qualquer chamada;
- grava cada evento em `payment_events` com o `event_id` como chave única, de
  modo que uma reentrega não libera acesso duas vezes.

> **O acesso pago só é liberado pelo webhook.** A tela de checkout nunca
> promove a assinatura. Se o webhook não estiver configurado, o pagamento
> acontece no provedor e o acesso não é liberado — é o modo de falhar certo.

### Teste de ponta a ponta antes de abrir ao público

1. Assine com cartão de teste no sandbox.
2. Confirme que `subscriptions.status` passa de `pending` para `active`.
3. Confirme que uma linha apareceu em `payment_events` com `processed_at`.
4. Cancele pelo aplicativo e confirme `status = canceled` e a perda de acesso
   no fim do período.
5. Reenvie o mesmo evento pelo painel do Asaas e confirme que **nada muda** —
   é a verificação de idempotência.

---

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
   | `ASAAS_API_KEY` | painel do Asaas | não | Production, Preview |
   | `ASAAS_API_URL` | sandbox: `https://api-sandbox.asaas.com/v3` | não | Production, Preview |
   | `ASAAS_WEBHOOK_TOKEN` | segredo escolhido por você | não | Production, Preview |

   Faltando as duas primeiras, toda rota redireciona para
   `/configuracao-necessaria` em vez de quebrar — é o modo de falhar certo, e
   serve de verificação de que as variáveis chegaram.
3. `NEXT_PUBLIC_SITE_URL` precisa bater com o domínio real, senão os links de
   confirmação de e-mail e o retorno do checkout apontam para o lugar errado.
4. Depois do primeiro deploy, volte ao Supabase e ao Asaas e atualize as URLs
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
