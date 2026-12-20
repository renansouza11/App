# SELAH

Plataforma de espiritualidade e desenvolvimento familiar cristão.
Next.js 15 · TypeScript · Tailwind · Supabase · Gemini · Cakto.

> **Cultive sua fé. Fortaleça sua família.**

---

## O que está pronto

| Área | Situação |
|---|---|
| Identidade visual e design system | Completo (tokens, componentes, tipografia) |
| Landing page pública | Completa |
| Autenticação (cadastro, login, recuperação, troca de senha) | Completa |
| Onboarding em 6 passos | Completo |
| Dashboard do assinante | Completo |
| Devocionais, jornadas, família, Kids, diário de oração | Completos |
| Geração com IA (Gemini) + verificação de referências | Completa |
| Assinaturas (Cakto, checkout hospedado) + webhook assinado como fonte de verdade | Completo |
| Painel administrativo | Completo |
| Banco de dados, RLS, migrations versionadas | Completos e **testados** |
| Termos de uso e política de privacidade | Minutas, pendentes de revisão jurídica |

**O que já rodou contra serviço real:** as 12 migrations e os GRANT foram
aplicados num projeto Supabase hospedado e verificados — 40 políticas, nenhuma
tabela sem política, `service_role` sem permissão sobre o diário de oração, e o
gatilho de cadastro criando perfil, família, membro `owner`, preferências e
assinatura `free/active`. O aplicativo foi percorrido pela interface contra esse
projeto: cadastro, login, onboarding e nove rotas privadas, sem erro de console.
As contas de teste foram apagadas depois.

**O que nunca foi executado contra serviço real:** nenhuma chamada ao Gemini e
**nenhuma chamada à API da Cakto**. O cliente de pagamentos foi escrito contra a
documentação pública, não contra a API em execução — e a Cakto **não tem
sandbox**: não existe como exercitar uma cobrança sem cobrar alguém de verdade.

Antes de abrir ao público, duas coisas precisam de conferência manual:

1. **o preço de cada oferta**, visto no painel da Cakto. Os valores vão em
   reais como string decimal (`"14.90"`); abra a oferta e confira se diz
   R$ 14,90 antes de divulgar o link;
2. **uma assinatura de verdade do plano mais barato**, para ver o webhook
   liberar o acesso, o cancelamento preservar o período pago e o estorno
   derrubá-lo.

O roteiro, com o gasto mínimo possível, está em
[docs/implantacao.md](docs/implantacao.md), item 3.6.

**O que foi executado de verdade:**

- As migrations foram aplicadas em um PostgreSQL 16 real e o isolamento entre
  famílias foi testado com 27 asserções — inclusive a de que o cliente
  administrativo não alcança o diário de oração, e a de que o banco recusa duas
  assinaturas vivas para a mesma família. Rode com `npm run test:db`.
- A verificação de assinatura do webhook segue o exemplo oficial da Cakto
  (HMAC-SHA256 sobre `{timestamp}.{corpo cru}`, header `v1=<hex>`, tolerância de
  5 minutos, comparação em tempo constante). Sem segredo configurado, a rota
  responde 503 em vez de aceitar tudo. Isso **não** foi exercitado contra uma
  entrega real da Cakto — a fórmula é diferente da do provedor anterior, cujos
  testes não se transferem.
- As 22 telas do produto foram renderizadas e conferidas em viewport de iPhone,
  com o aplicativo rodando contra um PostgreSQL com este schema, estas
  políticas e uma camada REST real, após login com sessão e cookies. As
  consultas, os gates de plano e os cálculos de progresso vieram do banco, não
  de dados de exemplo no código.

---

## Começando

```bash
npm install
cp .env.example .env.local   # preencha os valores
npm run dev
```

Sem as variáveis do Supabase, a aplicação sobe e a landing page funciona; as
rotas privadas redirecionam para `/configuracao-necessaria` em vez de quebrar.

### Variáveis de ambiente

| Variável | Onde é usada | Obrigatória |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | cliente e servidor | sim |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | cliente e servidor | sim |
| `SUPABASE_SERVICE_ROLE_KEY` | **somente servidor** | sim |
| `GEMINI_API_KEY` | somente servidor | para a IA |
| `GEMINI_MODEL` | somente servidor | opcional |
| `CAKTO_CLIENT_ID` | somente servidor | para cobrança |
| `CAKTO_CLIENT_SECRET` | **somente servidor** | para cobrança |
| `CAKTO_WEBHOOK_SECRET` | somente servidor | **sem ele o webhook responde 503** |
| `CAKTO_WEBHOOK_TOLERANCE_SECONDS` | somente servidor | opcional; padrão 300 |
| `NEXT_PUBLIC_SITE_URL` | links de e-mail e retorno | sim |

Nenhuma chave de serviço é importada em componente de cliente. Os módulos que
as tocam começam com `import 'server-only'`, o que faz o build falhar se isso
mudar — foi assim que um vazamento acidental foi pego durante o
desenvolvimento.

---

## Banco de dados

As migrations são versionadas e precisam ser aplicadas **em ordem**:

```
supabase/migrations/
  0001_schema.sql       tabelas, enums, triggers, criação automática de família
  0002_rls.sql          Row Level Security em 23 tabelas
  0003_seed_plans.sql   os quatro planos e suas cotas
  0004_seed_content.sql conteúdo inicial (8 devocionais, 6 jornadas, Kids…)
  0005_grants.sql       privilégios de tabela por papel
```

No Supabase, cole cada arquivo no SQL Editor na ordem, ou use a CLI:

```bash
supabase link --project-ref SEU_REF
supabase db push
```

### Testar o isolamento

```bash
npm run test:db
```

Sobe um PostgreSQL temporário, aplica tudo do zero e verifica, entre outras
coisas, que um usuário não alcança o registro de oração de outro, que forjar
`user_id` é recusado e que o papel administrativo é barrado no diário de
oração. Não precisa de rede nem de credenciais. Precisa do PostgreSQL
instalado localmente.

---

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | desenvolvimento |
| `npm run build` | build de produção |
| `npm run typecheck` | TypeScript sem emitir |
| `npm run lint` | ESLint do Next |
| `npm run test:db` | testes de isolamento do banco |

---

## Estrutura

```
src/
  app/
    (auth)/          entrar, cadastro, recuperação de senha
    (legal)/         termos e privacidade
    app/             aplicativo do assinante (protegido)
    admin/           painel administrativo (protegido + admin_users)
    api/             IA, checkout, webhook de pagamento
  components/
    ui/              primitivos (shadcn-style, escritos à mão)
    marketing/       seções da landing
    app/             componentes do produto
    brand/           marca
  lib/
    supabase/        clientes de browser, servidor e serviço
    actions/         Server Actions (toda escrita passa por aqui)
    data/            leituras (server-only)
    ai/              prompts, Gemini, validação de referências bíblicas
    payments/        cliente Cakto (servidor): checkout, assinaturas, webhook
supabase/
  migrations/        SQL versionado
  tests/             testes de isolamento
scripts/             utilitários de desenvolvimento
docs/                implantação e modelo de segurança
```

---

## Leia também

- [docs/implantacao.md](docs/implantacao.md) — Supabase, Gemini, Cakto, webhook, Vercel
- [docs/seguranca.md](docs/seguranca.md) — modelo de segurança, privacidade e regras da IA
