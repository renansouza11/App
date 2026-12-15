# Modelo de segurança e privacidade

Este documento descreve o que o sistema faz, não o que se pretende que ele
faça. Cada afirmação aqui pode ser verificada no código ou reproduzida com
`npm run test:db`.

---

## 1. Camadas

| Camada | O que garante |
|---|---|
| Middleware | redireciona rotas privadas de quem não tem sessão |
| Server Actions e Route Handlers | validam entrada com Zod e checam plano e cota |
| Row Level Security | decide **quais linhas** cada papel enxerga |
| `GRANT`/`REVOKE` | decide se o papel **encosta na tabela** |

As duas últimas são independentes. Um papel sem `GRANT` falha antes de
qualquer política ser avaliada. É esse o mecanismo usado para proteger o
diário de oração do próprio servidor.

---

## 2. Diário de oração

O registro mais sensível da plataforma recebe tratamento próprio.

- Todo registro nasce `visibility = 'private'`. Compartilhar com a família é
  uma ação explícita, por registro.
- A política de `SELECT` permite apenas o autor ou, quando compartilhado, a
  própria família:

  ```sql
  user_id = auth.uid()
  or (visibility = 'family' and family_id = public.current_family_id())
  ```

- O papel `service_role` — usado pelo painel administrativo, pelo webhook de
  pagamento e pela telemetria de IA — **tem `BYPASSRLS`**. Nenhuma política o
  deteria. O que o detém é `0005_grants.sql`:

  ```sql
  revoke all on public.prayer_entries from service_role, anon;
  ```

  Consequência: qualquer código futuro que tente ler o diário com a chave de
  serviço falha de imediato, em vez de vazar em silêncio. O teste
  `service_role NÃO alcança o diário de oração` cobre exatamente isso.

- Nenhum registro de oração é enviado ao provedor de IA.

---

## 3. Isolamento entre famílias

Funções auxiliares `SECURITY DEFINER` (`current_family_id()`, `is_admin()`,
`is_family_guardian()`, `family_plan_tier()`) existem para que as políticas não
se consultem em recursão. Todas as 23 tabelas têm `FORCE ROW LEVEL SECURITY`,
o que aplica as políticas inclusive ao dono da tabela.

Verificado por teste: um usuário não lê perfis, orações nem progresso de outra
família; forjar `user_id` em uma inserção é recusado; apagar registro alheio
afeta zero linhas.

---

## 4. Pagamentos

- `POST /api/pagamentos/webhook` é a **única** fonte de verdade sobre o status
  de uma assinatura. O retorno do checkout no navegador nunca libera acesso.
- **A notificação do Mercado Pago não é fonte de verdade — a API é.** A
  notificação não carrega status, só um tipo e um id. A rota relê o recurso em
  `GET /preapproval/{id}`, `GET /authorized_payments/{id}` ou
  `GET /v1/payments/{id}` com o nosso access token e decide pelo que a API
  responde. Uma notificação forjada só consegue nos fazer reler um recurso que
  já é nosso; não consegue liberar acesso.
- Não há validação HMAC do header `x-signature`, de propósito: a documentação
  pública não publica o template a ser montado antes do hash, e o segredo do
  painel é declarado indisponível para Assinaturas. Escrever isso de memória
  recusaria toda notificação legítima ou aceitaria forjadas achando que foram
  conferidas. A releitura na API cobre o mesmo risco, e melhor.
- Defesa adicional sob nosso controle: se `MERCADOPAGO_WEBHOOK_TOKEN` estiver
  definido, a rota exige o mesmo valor em `?token=` na URL cadastrada no painel.
  Sem `MERCADOPAGO_ACCESS_TOKEN` a rota responde 503, porque sem credencial não
  há releitura — e sem releitura não se libera nada.
- Quando a releitura falha, a rota devolve 502 **sem** marcar o evento como
  processado. O Mercado Pago reenvia a cada 15 minutos; reprocessar depois é
  melhor do que decidir acesso sem saber o estado real.
- Idempotência por `payment_events.event_id` único mais `processed_at`: uma
  reentrega não concede acesso duas vezes.
- O cancelamento é de um clique, sem retenção, sem pergunta obrigatória e sem
  apelo emocional. Isso é uma decisão de produto registrada em código, não um
  detalhe de interface.

---

## 5. Regras da IA

Definidas uma vez em `src/lib/ai/prompts.ts` (`SYSTEM_RULES`) e aplicadas a
toda geração:

1. não inventar referências bíblicas;
2. não reproduzir texto integral de traduções protegidas — apenas a referência;
3. não falar em nome de Deus;
4. não apresentar interpretação como verdade absoluta;
5. não substituir aconselhamento pastoral, psicológico ou médico;
6. não usar culpa, medo ou pressão espiritual;
7. não abordar política partidária, doutrina denominacional, prosperidade
   como promessa ou cura garantida;
8. não mencionar dados pessoais de crianças.

### Verificação de referências

Prompt não é garantia. Por isso `src/lib/ai/bible.ts` mantém o cânone (66
livros e seu número de capítulos, com apelidos comuns) e
`generateStructured()` extrai **todas** as referências do JSON gerado e valida
cada uma. Se qualquer referência não existir, a resposta inteira é descartada
e o usuário recebe erro 422 — nada parcialmente válido chega à tela. A
tentativa é registrada em `ai_usage` com `status = 'blocked'`, e o painel
administrativo mostra essa contagem.

O texto do versículo **nunca** vem do modelo: vem do banco, de edição
licenciada. O modelo produz apenas a referência e o conteúdo autoral.

### O que é enviado ao provedor

Apenas o tema digitado e as preferências gerais da família (objetivos e faixas
etárias). Não são enviados nome, e-mail, nomes de membros, reflexões nem
registros de oração.

---

## 6. Crianças

- Perfis infantis não têm login próprio. Existem dentro da conta de um
  responsável.
- Não há chat aberto, mensagens entre usuários nem publicidade.
- Coletamos nome ou apelido e **faixa etária** — não data de nascimento, não
  documento, não contato.
- A pontuação dos quizzes de SELAH Kids vive no estado local do componente e
  não é enviada ao servidor.

---

## 7. Segredos

- Módulos que tocam chaves de serviço começam com `import 'server-only'`. Se
  um componente de cliente importar um deles, o build falha. Isso aconteceu
  durante o desenvolvimento, com `lib/data/prayers.ts`, e foi corrigido
  extraindo as constantes compartilhadas para `lib/prayer-categories.ts`.
- `.env` e `.env*.local` estão no `.gitignore`.
- Cabeçalhos de segurança (`X-Frame-Options`, `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy`) são definidos em `next.config.mjs`.

---

## 8. O que ainda não foi verificado

Já verificado contra o projeto Supabase real:

- as migrations, inclusive os GRANT de `0005` — 40 políticas, nenhuma tabela
  sem política, e `service_role` sem qualquer permissão sobre `prayer_entries`;
- o gatilho de cadastro: um insert em `auth.users` cria perfil, família, membro
  `owner`, preferências e assinatura `free/active`. Os usuários de teste foram
  apagados em seguida;
- o linter de segurança do Supabase, que motivou a migration `0006`.

Ainda não verificado, por ausência de credenciais:

- nenhuma chamada real ao Gemini;
- **nenhuma chamada real ao Mercado Pago**, nem em teste. O cliente em
  `src/lib/payments/mercadopago.ts` foi escrito contra a documentação oficial
  lida nesta data, não contra a API em execução. O corpo de cancelamento
  (`{"status":"cancelled"}`) está deduzido do enum, porque a documentação não
  traz exemplo;
- o fluxo de cobrança não foi exercitado nem em sandbox;
- a autenticação pela interface, com e-mail de confirmação, não foi exercitada
  ponta a ponta.

O roteiro de verificação está em [implantacao.md](implantacao.md).
