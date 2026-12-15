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

Provedor: **Appmax**.

- `POST /api/pagamentos/webhook` é a **única** fonte de verdade sobre o status
  de uma assinatura. O retorno do checkout no navegador nunca libera acesso.
- **A assinatura HMAC do webhook é conferida de verdade.** A Appmax manda o
  header `Signature` com `hex(HMAC-SHA256(segredo, corpo cru))`. A rota lê o
  corpo cru antes de qualquer parse (reserializar o JSON mudaria o hash) e
  compara com `crypto.timingSafeEqual`. O que não confere recebe 401 e não é
  processado.

  Verificado por teste HTTP contra a rota em execução: sem header, com
  assinatura forjada, com assinatura curta e com assinatura feita com outro
  segredo → **401** nos quatro casos; assinatura válida com o segredo corrente,
  com o segredo anterior (rotação) e em hex maiúsculo → **aceita** nos três.
- **Sem `APPMAX_WEBHOOK_SECRET` a rota responde 503**, em vez de aceitar tudo.
  Um webhook sem verificação de assinatura seria um endpoint público capaz de
  liberar acesso pago. Também verificado por teste.
- **A notificação não é a palavra final — o estado atual do pedido é.** Antes de
  liberar acesso, a rota relê `GET /v1/orders/{order_id}` com as nossas
  credenciais. A assinatura HMAC prova que a mensagem veio da Appmax, não que o
  pedido ainda esteja pago: a ordem de entrega dos eventos não é garantida e um
  estorno pode já ter acontecido. Status fora da lista conhecida de "pago" é
  tratado como não pago — o lado seguro do erro.
- **Falha de infraestrutura não vira "evento ignorado".** Se a releitura falha,
  ou se o banco está indisponível em qualquer das consultas que decidem acesso,
  a rota devolve 502 **sem** marcar o evento como processado. A Appmax reentrega
  4 vezes (na hora, +10s, +100s, +1000s). Engolir esses erros perderia uma
  confirmação de pagamento em silêncio, e o assinante ficaria pagando sem
  acesso.
- Idempotência por `payment_events.event_id` único mais `processed_at`, nas
  chaves que a própria Appmax sugere: `order_id + event` para pedidos,
  `event + subscription_id + order_id` para assinaturas. Uma reentrega não
  concede acesso duas vezes.
- **Proteção contra cobrança dupla.** A recorrência (`POST /v1/subscriptions`)
  é criada uma vez só, protegida pelo `provider_subscription_id` já gravado. Se
  a gravação final falhar logo depois de criar a recorrência, a rota responde
  200 em vez de pedir reentrega — pedir reentrega criaria uma segunda assinatura
  recorrente e o assinante seria cobrado duas vezes por mês. O vínculo é
  consertado pelo evento `subscription_created`, que chega com o `order_id` e
  reencontra a mesma linha.
- **Nenhum dado de cartão passa pelo SELAH.** O número, a validade e o CVV são
  tokenizados no navegador pelo Appmax JS e vão direto para a Appmax; o servidor
  recebe só um token de uso único. A alternativa, `POST /v1/payments/tokenize`
  chamada do nosso servidor, colocaria o projeto dentro do escopo PCI-DSS.
- O IP da sessão é coletado pelo Appmax JS, não pelo nosso header: a
  documentação diz que essa coleta é obrigatória e que "não existe alternativa
  via API só para esta etapa".
- Os metadados enviados à Appmax (`selah_family_id`, `selah_plan_id`) são só
  identificadores internos. A documentação avisa que metadata volta **sem
  máscara** em consultas e webhooks, então nada de CPF, cartão, token ou dado
  pessoal vai ali.
- A linha em `subscriptions` é gravada **antes** da cobrança, como `pending`:
  o webhook pode chegar em segundos e precisa achar a assinatura. Se a gravação
  falha, nada é cobrado.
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
- a regra de uma assinatura viva por família, e o caminho de troca de plano que
  cabe dentro dela sem afrouxá-la;
- o gatilho de cadastro: um insert em `auth.users` cria perfil, família, membro
  `owner`, preferências e assinatura `free/active`. Os usuários de teste foram
  apagados em seguida;
- o linter de segurança do Supabase, que motivou a migration `0006`.

Ainda não verificado, por ausência de credenciais:

- nenhuma chamada real ao Gemini;
- **nenhuma chamada real à API da Appmax**, nem em sandbox. O cliente em
  `src/lib/payments/appmax.ts` foi escrito contra a documentação oficial lida
  nesta data, não contra a API em execução. O que foi exercitado de verdade é a
  verificação de assinatura do webhook, por teste HTTP contra a rota rodando;
- **a unidade monetária não está confirmada** e é o risco aberto mais
  importante. A documentação não declara se `unit_value` e `products_value` em
  `POST /v1/orders` são reais ou centavos: o único endpoint que declara a
  unidade (`/v1/payment-link`) diz centavos, os exemplos de pedido usam inteiros
  compatíveis com centavos mas a prosa da mesma página fala em reais, e os
  exemplos de assinatura usam decimal. O código assume centavos e concentra a
  conversão em `toAppmaxValue`. Se estiver errado, R$14,90 vira R$1.490,00 ou
  R$0,15. O procedimento de confirmação está em
  [implantacao.md, item 3.5](implantacao.md);
- **a assinatura exata do objeto global do Appmax JS não está confirmada.** A
  documentação define os requisitos (arquivo do script, externalId, nomes exatos
  dos campos, retorno `{ token }`) mas não publica a forma do objeto no
  `window`. `resolveAppmax`, em `src/lib/payments/appmax-browser.ts`, aceita as
  formas plausíveis e, se nenhuma servir, lança um erro que diz o que encontrou
  — é o único ponto do projeto que depende disso;
- **a rota de cancelamento na Appmax está deduzida.**
  `POST /v1/subscriptions/{id}/cancel` segue o padrão da API, mas a documentação
  descreve o cancelamento só pelos eventos. Se der 404, o cancelamento local
  continua funcionando, então ninguém fica preso na assinatura;
- o fluxo de cobrança não foi exercitado nem em sandbox;
- a autenticação pela interface, com e-mail de confirmação, não foi exercitada
  ponta a ponta.

O roteiro de verificação está em [implantacao.md](implantacao.md).
