# SELAH

Plataforma de espiritualidade e desenvolvimento familiar cristão.
Next.js 15 · TypeScript · Tailwind · Supabase · Gemini · Mercado Pago.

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
| Assinaturas (Mercado Pago) + webhook como fonte de verdade | Completo |
| Painel administrativo | Completo |
| Banco de dados, RLS, migrations versionadas | Completos e **testados** |
| Termos de uso e política de privacidade | Minutas, pendentes de revisão jurídica |

**O que já rodou contra serviço real:** as migrations e os GRANT foram
aplicados num projeto Supabase e verificados — 40 políticas, nenhuma tabela sem
política, `service_role` sem permissão sobre o diário de oração, e o gatilho de
cadastro criando perfil, família, membro `owner`, preferências e assinatura
`free/active`.

**O que nunca foi executado contra serviço real:** nenhuma chamada ao Gemini e
**nenhuma chamada ao Mercado Pago**, nem em teste. O cliente de pagamentos foi
escrito contra a documentação oficial, não contra a API em execução. O primeiro
teste de cobrança ponta a ponta precisa acontecer com as credenciais de teste
configuradas, antes de cobrar de alguém. Veja
[docs/implantacao.md](docs/implantacao.md).

**O que foi executado de verdade:**

- As migrations foram aplicadas em um PostgreSQL 16 real e o isolamento entre
  famílias foi testado com 19 asserções — inclusive a de que o cliente
  administrativo não alcança o diário de oração. Rode com `npm run test:db`.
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
| `MERCADOPAGO_ACCESS_TOKEN` | somente servidor | para cobrança |
| `MERCADOPAGO_WEBHOOK_TOKEN` | somente servidor | recomendado, autentica o webhook |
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
    payments/        cliente Mercado Pago
supabase/
  migrations/        SQL versionado
  tests/             testes de isolamento
scripts/             utilitários de desenvolvimento
docs/                implantação e modelo de segurança
```

---

## Leia também

- [docs/implantacao.md](docs/implantacao.md) — Supabase, Gemini, Mercado Pago, webhook, Vercel
- [docs/seguranca.md](docs/seguranca.md) — modelo de segurança, privacidade e regras da IA
