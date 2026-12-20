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

Provedor: **Cakto**, em **checkout hospedado**.

A decisão de desenho que governa tudo aqui: o pagamento acontece numa página da
Cakto, não no SELAH. O assinante é levado para `pay.cakto.com.br/{oferta}` e
informa cartão, CPF e telefone **à Cakto**. Duas consequências:

- **nenhum dado de cartão existe no SELAH** — nem número, nem validade, nem CVV,
  nem token. O projeto fica fora do escopo PCI-DSS por não tocar no dado, e não
  por tratá-lo com cuidado;
- **não pedimos CPF nem telefone**. Eram exigidos pelo modelo anterior, de
  cobrança direta. Hoje não há formulário que os peça, o que atende à regra de
  não solicitar dado pessoal desnecessário.

Como não há sandbox na Cakto, essa escolha também é a que permite conferir o
máximo sem cobrar ninguém.

- `POST /api/pagamentos/webhook` é a **única** fonte de verdade sobre o status
  de uma assinatura. A tela nunca libera acesso.
- **A assinatura HMAC do webhook é conferida de verdade.** A Cakto manda
  `X-Cakto-Timestamp` e `X-Cakto-Signature: v1=<hex>`, com
  `HMAC-SHA256(segredo, "{timestamp}.{corpo cru}")`. A rota lê o corpo cru antes
  de qualquer parse (reserializar o JSON mudaria o hash), compara com
  `crypto.timingSafeEqual` e exige que o timestamp esteja dentro de 5 minutos —
  sem essa janela, uma entrega capturada poderia ser reenviada indefinidamente.
  O que não confere recebe 401 e não é processado.
- **O campo `secret` do corpo é ignorado.** A Cakto o inclui no payload, e é
  tentador conferi-lo. Mas conferir o corpo contra si mesmo não prova nada:
  quem consegue forjar o corpo forja o campo junto. Só o HMAC sobre o corpo cru,
  com um segredo que não viaja, prova origem.
- **Sem `CAKTO_WEBHOOK_SECRET` a rota responde 503**, em vez de aceitar tudo.
  Um webhook sem verificação de assinatura seria um endpoint público capaz de
  liberar acesso pago de graça.
- **Os dados pessoais do comprador não são gravados.** Antes de escrever em
  `payment_events.payload`, a rota remove o `secret` (é uma credencial, e
  guardá-la em milhares de linhas de auditoria seria espalhá-la) e o bloco
  `customer` — nome, e-mail, CPF, telefone —, guardando apenas um id. Esses
  dados existem no painel da Cakto, que é a fonte; copiá-los para cá recriaria
  justamente o cadastro que decidimos não ter.
- **A identidade do comprador não é adivinhada.** O vínculo entre a compra e a
  família vem de `checkout_intents`: antes de mandar alguém para a Cakto,
  gravamos a intenção e mandamos um token aleatório em `?callback=`. O token é
  aleatório, e não o `family_id`, porque a URL fica à vista do comprador e da
  Cakto — um id interno ali permitiria forjar um `callback` apontando para a
  família de outra pessoa. É de uso único. Um pagamento que chega sem intenção
  conhecida e sem assinatura conhecida é registrado e **não libera acesso a
  ninguém**: casar por e-mail deixaria alguém assumir a assinatura de outro.
- `checkout_intents` é **somente leitura** para o usuário logado, e só da
  própria família (RLS, com `force row level security`). Se ele pudesse
  inserir, criaria uma intenção apontando para o Premium e a consumiria sem
  pagar. Verificado por teste: usuário logado não insere; Ana lê a própria
  intenção; Bruno não alcança a dela.
- **Falha no meio não vira "evento ignorado" — mas aqui o cuidado é outro.** A
  Cakto **não reentrega uma resposta não-2xx**; a retentativa automática só
  ocorre quando a entrega falha antes da resposta (rede ou timeout). Então um
  erro nosso é uma confirmação perdida até alguém reenviar à mão. Por isso
  `processed_at` só é gravado no fim, depois do efeito: o reenvio manual
  reprocessa de verdade em vez de ser descartado como repetido. E por isso o
  caminho é curto e sem chamada de rede — a Cakto corta a conexão em 8 segundos.
- Idempotência por `payment_events.event_id` único
  (`cakto:{evento}:{data.id}`) mais `processed_at`. A Cakto não manda id por
  entrega; a documentação recomenda deduplicar pelo id do pedido, e o nome do
  evento entra na chave porque o mesmo pedido gera eventos diferentes ao longo
  da vida da assinatura.
- **Nenhuma transição encurta um período já pago.** A ordem de entrega dos
  eventos não é garantida, então a renovação só estende. A exceção é
  deliberada: `refund` e `chargeback` cortam o acesso na hora, porque o período
  deixou de estar pago.
- **Cancelar não tira o que já foi pago.** A rota de cancelamento promete
  acesso até o fim do período, e `getSessionContext` reconhece assinatura
  cancelada cujo `current_period_end` ainda está no futuro. Sem isso a promessa
  seria falsa e a pessoa perderia o mês que pagou no instante do clique.
- O cancelamento é de um clique, sem retenção, sem pergunta obrigatória e sem
  apelo emocional. A chamada à Cakto vem **antes** da gravação local: ao
  contrário, a tela diria "cancelado" e a cobrança seguiria no mês seguinte.
  Isso é uma decisão de produto registrada em código, não um detalhe de
  interface.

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

Verificado contra o Supabase hospedado, pela interface do aplicativo:

- cadastro, login pelo GoTrue real, onboarding percorrido e persistido, e nove
  rotas privadas abrindo sem erro de console;
- as rotas privadas redirecionam quem não está autenticado; `/admin` recusa
  quem não é administrador; o conteúdo de plano pago recusa quem está no
  gratuito;
- com um token real, o PostgREST devolve só o perfil do próprio usuário, aceita
  a escrita do próprio registro e **recusa** uma inserção com `user_id` forjado;
- as contas de teste foram apagadas depois.

Ainda não verificado, por ausência de credenciais:

- nenhuma chamada real ao Gemini;
- **nenhuma cobrança.** A Cakto **não tem sandbox**: não existe forma de
  exercitar uma cobrança sem cobrar alguém de verdade. O roteiro de
  conferência, com o gasto mínimo possível, está em
  [implantacao.md, item 3.6](implantacao.md).

  O que já foi exercitado contra a API real, em 2026-12-20, com credenciais do
  usuário: autenticação (`POST /token/`, token de 10h), as leituras de
  `/products/`, `/offers/`, `/subscriptions/` e `/webhook/`, e a **criação dos
  três produtos de assinatura** do SELAH. As três ofertas foram conferidas
  abrindo a página de checkout: nome certo, "Renovação mensal" e R$ 14,90 /
  R$ 24,90 / R$ 34,90 — o que confirma, em produção, que o valor vai em reais
  como string decimal. Nenhuma cobrança foi feita;
- **os valores vão em reais, como string decimal** (`"14.90"`), conforme a
  documentação, e a conversão está concentrada em `toCaktoAmount`. Como não há
  sandbox, a primeira conferência é visual: abrir a oferta no painel da Cakto e
  ver se diz R$ 14,90 antes de divulgar o link;
- a verificação de assinatura do webhook foi escrita conforme o exemplo oficial
  (HMAC sobre `{timestamp}.{corpo cru}`, header `v1=<hex>`, tolerância de 5
  minutos), mas **não foi exercitada contra uma entrega real da Cakto**. A
  versão anterior desta rota, para outro provedor, tinha essa verificação
  testada por HTTP; esses testes não se transferem, porque a fórmula mudou.

O roteiro de verificação está em [implantacao.md](implantacao.md).
