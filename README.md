# SELAH

Plataforma de espiritualidade e desenvolvimento familiar cristão.
Next.js 15 · TypeScript · Tailwind · Supabase · Gemini · Appmax.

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
| Assinaturas (Appmax, cartão recorrente) + webhook assinado como fonte de verdade | Completo |
| Painel administrativo | Completo |
| Banco de dados, RLS, migrations versionadas | Completos e **testados** |
| Termos de uso e política de privacidade | Minutas, pendentes de revisão jurídica |

**O que já rodou contra serviço real:** as migrations e os GRANT foram
aplicados num projeto Supabase e verificados — 40 políticas, nenhuma tabela sem
política, `service_role` sem permissão sobre o diário de oração, e o gatilho de
cadastro criando perfil, família, membro `owner`, preferências e assinatura
`free/active`.

**O que nunca foi executado contra serviço real:** nenhuma chamada ao Gemini e
**nenhuma chamada à API da Appmax**, nem em sandbox. O cliente de pagamentos foi
escrito contra a documentação oficial, não contra a API em execução. Duas coisas
dependem de confirmação em sandbox antes de qualquer cobrança real:

1. **a unidade monetária** de `POST /v1/orders` — a documentação não a declara, e
   o código assume centavos; se estiver errado, R$14,90 vira R$1.490,00 ou R$0,15;
2. **a forma do objeto global do Appmax JS**, que a documentação não publica.

O procedimento está em [docs/implantacao.md](docs/implantacao.md), itens 3.5 e
3.6. Até isso estar conferido, mantenha `APPMAX_ENV=sandbox`.

**O que foi executado de verdade:**

- As migrations foram aplicadas em um PostgreSQL 16 real e o isolamento entre
  famílias foi testado com 23 asserções — inclusive a de que o cliente
  administrativo não alcança o diário de oração, e a de que o banco recusa duas
  assinaturas vivas para a mesma família. Rode com `npm run test:db`.
- A verificação de assinatura do webhook foi exercitada por teste HTTP contra a
  rota em execução: sem header, com assinatura forjada, curta ou feita com outro
  segredo → 401 nos quatro casos; assinatura válida com o segredo corrente, com
  o anterior (rotação) e em hex maiúsculo → aceita nos três. Sem segredo
  configurado, a rota responde 503 em vez de aceitar tudo.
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
| `APPMAX_CLIENT_ID` | somente servidor | para cobrança |
| `APPMAX_CLIENT_SECRET` | **somente servidor** | para cobrança |
| `APPMAX_ENV` | somente servidor | opcional; padrão `sandbox` |
| `APPMAX_WEBHOOK_SECRET` | somente servidor | **sem ele o webhook responde 503** |
| `NEXT_PUBLIC_APPMAX_EXTERNAL_ID` | cliente | para tokenizar o cartão |
| `NEXT_PUBLIC_APPMAX_ENV` | cliente | opcional; padrão `sandbox` |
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
    payments/        cliente Appmax (servidor) e ponte com o Appmax JS (navegador)
supabase/
  migrations/        SQL versionado
  tests/             testes de isolamento
scripts/             utilitários de desenvolvimento
docs/                implantação e modelo de segurança
```

---

## Leia também

- [docs/implantacao.md](docs/implantacao.md) — Supabase, Gemini, Appmax, webhook, Vercel
- [docs/seguranca.md](docs/seguranca.md) — modelo de segurança, privacidade e regras da IA
