import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * Cliente da API da Appmax.
 *
 * Documentação: https://docs.appmax.com.br
 *
 * Nenhuma função deste módulo deve ser chamada do browser: o client_secret dá
 * acesso total à conta.
 *
 * ---------------------------------------------------------------------------
 * UNIDADE MONETÁRIA — LEIA ANTES DE COBRAR DE ALGUÉM DE VERDADE
 * ---------------------------------------------------------------------------
 * A documentação **não** declara a unidade de `unit_value`, `products_value`,
 * `discount_value` e `shipping_value` em `POST /v1/orders`. O que se sabe:
 *
 *   • `POST /v1/payment-link` declara explicitamente centavos ("O campo
 *     `value` é informado em centavos e o mínimo aceito é 500");
 *   • os exemplos de `/v1/orders` usam inteiros (1350, 10050), compatíveis com
 *     centavos, mas a prosa da própria página fala em reais e não bate com os
 *     exemplos;
 *   • os exemplos de assinatura usam decimal (`"freight_value": 19.9`).
 *
 * Adotamos **centavos** por ser a única unidade documentada na plataforma, e
 * concentramos a conversão em `toAppmaxValue` para que exista um lugar só a
 * mudar. Confirme no sandbox antes de ligar produção: crie um pedido de
 * R$14,90, consulte-o com `getOrder` e compare o total. O procedimento está em
 * docs/implantacao.md.
 */

const SANDBOX = {
  auth: 'https://auth.sandboxappmax.com.br',
  api: 'https://api.sandboxappmax.com.br',
}

const PRODUCTION = {
  auth: 'https://auth.appmax.com.br',
  api: 'https://api.appmax.com.br',
}

function hosts() {
  // Produção só quando pedida explicitamente. O padrão seguro é o sandbox.
  return process.env.APPMAX_ENV === 'production' ? PRODUCTION : SANDBOX
}

export function isAppmaxConfigured() {
  return Boolean(process.env.APPMAX_CLIENT_ID && process.env.APPMAX_CLIENT_SECRET)
}

export function isAppmaxProduction() {
  return process.env.APPMAX_ENV === 'production'
}

export class AppmaxError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message)
    this.name = 'AppmaxError'
  }
}

/**
 * Converte centavos para o valor que a API recebe.
 *
 * Único ponto de conversão do módulo — ver o aviso no topo do arquivo. Se a
 * confirmação no sandbox mostrar que a API espera reais, troque só aqui.
 */
function toAppmaxValue(cents: number): number {
  return Math.round(cents)
}

// ---------------------------------------------------------------------------
// Autenticação — OAuth2 client_credentials
// ---------------------------------------------------------------------------

/*
 * O token vale 1 hora e não há refresh token: pede-se outro quando expira.
 * O cache vive no módulo, ou seja, por instância da função serverless. Na pior
 * hipótese cada instância fria pede um token, o que é barato e correto.
 */
let cachedToken: { value: string; expiresAt: number } | null = null

/** Margem de segurança para não usar um token que expira no meio da chamada. */
const TOKEN_SKEW_MS = 60_000

async function accessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt - TOKEN_SKEW_MS > Date.now()) {
    return cachedToken.value
  }

  const clientId = process.env.APPMAX_CLIENT_ID
  const clientSecret = process.env.APPMAX_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    throw new Error('APPMAX_CLIENT_ID e APPMAX_CLIENT_SECRET são obrigatórios.')
  }

  const response = await fetch(`${hosts().auth}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
    cache: 'no-store',
  })

  if (!response.ok) {
    const text = await response.text()
    throw new AppmaxError(
      'Falha ao autenticar na Appmax. Confira client_id e client_secret.',
      response.status,
      text,
    )
  }

  const body = (await response.json()) as { access_token?: string; expires_in?: number }
  if (!body.access_token) {
    throw new AppmaxError('A Appmax não devolveu access_token.', 502, body)
  }

  cachedToken = {
    value: body.access_token,
    expiresAt: Date.now() + (body.expires_in ?? 3600) * 1000,
  }
  return cachedToken.value
}

interface RequestOptions {
  method?: string
  body?: unknown
  /**
   * Chave de idempotência. Aceita em POST /v1/orders, /v1/payments/* e
   * /v1/orders/refund-request. NÃO aceita em /v1/customers nem
   * /v1/subscriptions — a documentação não lista essas rotas.
   */
  idempotencyKey?: string
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = await accessToken()

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
  if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey

  const response = await fetch(`${hosts().api}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: 'no-store',
  })

  const text = await response.text()
  let body: unknown = null
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      if (!response.ok) {
        throw new AppmaxError(`Erro ${response.status} na API da Appmax.`, response.status, text)
      }
    }
  }

  if (!response.ok) {
    const problem = body as
      | { message?: string; reason?: string; errors?: { message?: unknown } }
      | null
    const description =
      problem?.message ?? problem?.reason ?? `Erro ${response.status} na API da Appmax.`
    throw new AppmaxError(description, response.status, body)
  }

  return body as T
}

// ---------------------------------------------------------------------------
// Metadados — como ligamos um pedido da Appmax a uma linha do nosso banco
// ---------------------------------------------------------------------------

/*
 * Limites da plataforma: até 50 chaves, chave de até 40 caracteres, valor
 * string de até 500. Número e booleano são recusados com 422 — "10", não 10.
 *
 * A documentação avisa que metadata volta SEM MÁSCARA em consultas e webhooks.
 * Portanto: nada de CPF, cartão, token ou dado pessoal aqui. Só os nossos
 * identificadores internos, que não dizem nada a quem não tem o banco.
 */
export function selahMetadata(familyId: string, planId: string): Record<string, string> {
  return { selah_family_id: familyId, selah_plan_id: planId }
}

export function readSelahMetadata(metadata: unknown): { familyId?: string; planId?: string } {
  if (!metadata || typeof metadata !== 'object') return {}
  const record = metadata as Record<string, unknown>
  const familyId = typeof record.selah_family_id === 'string' ? record.selah_family_id : undefined
  const planId = typeof record.selah_plan_id === 'string' ? record.selah_plan_id : undefined
  return { familyId, planId }
}

// ---------------------------------------------------------------------------
// Clientes
// ---------------------------------------------------------------------------

export interface AppmaxCustomer {
  id: number
}

/**
 * Cria ou atualiza o cliente.
 *
 * O cliente é identificado pela combinação first_name + last_name + email +
 * phone + ip, então o mesmo conjunto atualiza em vez de duplicar.
 *
 * O `ip` NÃO é opcional na prática: a documentação diz que "a coleta de IP via
 * Appmax JS é obrigatória para todas as integrações" e que "não existe
 * alternativa via API só para esta etapa". Quem coleta é o script no navegador;
 * o valor chega aqui pelo nosso próprio endpoint de checkout.
 */
export async function upsertCustomer(input: {
  firstName: string
  lastName: string
  email: string
  phone: string
  ip: string
  documentNumber?: string
}): Promise<AppmaxCustomer> {
  const result = await request<{ data: { customer: AppmaxCustomer } }>('/v1/customers', {
    method: 'POST',
    body: {
      first_name: input.firstName,
      last_name: input.lastName,
      email: input.email,
      phone: input.phone,
      ip: input.ip,
      ...(input.documentNumber ? { document_number: input.documentNumber } : {}),
    },
  })
  return result.data.customer
}

// ---------------------------------------------------------------------------
// Pedidos
// ---------------------------------------------------------------------------

export interface AppmaxOrder {
  id: number
  status?: string
  total?: number
  metadata?: Record<string, string>
}

export async function createOrder(input: {
  customerId: number
  planId: string
  planName: string
  amountCents: number
  familyId: string
  idempotencyKey: string
}): Promise<AppmaxOrder> {
  const value = toAppmaxValue(input.amountCents)
  const result = await request<{ data: { order: AppmaxOrder } }>('/v1/orders', {
    method: 'POST',
    idempotencyKey: input.idempotencyKey,
    body: {
      customer_id: input.customerId,
      products_value: value,
      discount_value: 0,
      shipping_value: 0,
      products: [
        {
          sku: `selah-${input.planId}`,
          name: `SELAH ${input.planName}`,
          quantity: 1,
          unit_value: value,
          type: 'digital',
        },
      ],
      metadata: selahMetadata(input.familyId, input.planId),
    },
  })
  return result.data.order
}

/** Releitura do pedido. Usada pelo webhook para confirmar antes de liberar acesso. */
export async function getOrder(orderId: number | string): Promise<AppmaxOrder> {
  const result = await request<{ data: { order?: AppmaxOrder } & AppmaxOrder }>(
    `/v1/orders/${encodeURIComponent(String(orderId))}`,
  )
  return result.data.order ?? result.data
}

// ---------------------------------------------------------------------------
// Pagamento no cartão
// ---------------------------------------------------------------------------

/**
 * Cobra no cartão usando um token gerado NO NAVEGADOR pelo Appmax JS.
 *
 * O número do cartão nunca passa pelo nosso servidor. A alternativa,
 * `POST /v1/payments/tokenize` chamada daqui, colocaria o SELAH dentro do
 * escopo PCI-DSS — a própria documentação diz que esse caminho só vale para
 * quem está nesse escopo. Não é o nosso caso, e não deve ser.
 */
export interface AppmaxPaymentResult {
  status?: string
  order_id?: number
  challenge_url?: string
}

export async function payWithCard(input: {
  orderId: number
  customerId: number
  cardToken: string
  holderName: string
  holderDocumentNumber: string
  installments?: number
  familyId: string
  planId: string
  idempotencyKey: string
}): Promise<AppmaxPaymentResult> {
  const result = await request<{ data: AppmaxPaymentResult }>('/v1/payments/credit-card', {
    method: 'POST',
    idempotencyKey: input.idempotencyKey,
    body: {
      order_id: input.orderId,
      customer_id: input.customerId,
      payment_data: {
        credit_card: {
          token: input.cardToken,
          holder_name: input.holderName,
          holder_document_number: input.holderDocumentNumber,
          installments: input.installments ?? 1,
          soft_descriptor: 'SELAH',
        },
      },
      metadata: selahMetadata(input.familyId, input.planId),
    },
  })
  return result.data
}

// ---------------------------------------------------------------------------
// Assinaturas (recorrência)
// ---------------------------------------------------------------------------

/**
 * A recorrência da Appmax é no CARTÃO. A documentação não descreve cobrança
 * recorrente automática em PIX: as retentativas são de cartão e o endpoint de
 * troca de forma de pagamento "troca apenas entre cartões de crédito".
 *
 * E a assinatura nasce de um pedido JÁ APROVADO — por isso ela é criada no
 * webhook, quando a primeira cobrança é confirmada, e não no checkout.
 */
export interface AppmaxSubscription {
  id: number
  uuid?: string
  status?: string
  next_charge_at?: string
  current_cycle?: number
}

export async function createSubscription(input: {
  orderId: number
  providerProductId: string
  intervalCount?: number
}): Promise<AppmaxSubscription> {
  const result = await request<{ data: AppmaxSubscription }>('/v1/subscriptions', {
    method: 'POST',
    body: {
      order_id: input.orderId,
      interval: 'month',
      interval_count: input.intervalCount ?? 1,
      products: [{ product_id: input.providerProductId, quantity: 1 }],
    },
  })
  return result.data
}

export async function getSubscription(id: number | string): Promise<AppmaxSubscription> {
  const result = await request<{ data: AppmaxSubscription }>(
    `/v1/subscriptions/${encodeURIComponent(String(id))}`,
  )
  return result.data
}

export async function cancelSubscription(id: number | string): Promise<void> {
  await request(`/v1/subscriptions/${encodeURIComponent(String(id))}/cancel`, { method: 'POST' })
}

// ---------------------------------------------------------------------------
// Webhook — verificação da assinatura
// ---------------------------------------------------------------------------

/**
 * `Signature = hex( HMAC-SHA256( chave = segredo, mensagem = corpo cru ) )`
 *
 * A mensagem é o corpo exatamente como chegou. Não dá para reserializar o JSON:
 * qualquer diferença de espaço ou ordem muda o hash. Por isso o chamador passa
 * o texto cru, antes de qualquer parse.
 *
 * A comparação é em tempo constante, como a documentação exige.
 *
 * Rotação: um segredo novo passa a valer na hora, mas reentregas de eventos
 * anteriores continuam assinadas com o antigo. Por isso aceitamos uma lista de
 * segredos — ponha o novo primeiro e mantenha o antigo durante a janela de
 * reentrega (cerca de 17 minutos).
 */
export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  const secrets = (process.env.APPMAX_WEBHOOK_SECRET ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  if (secrets.length === 0 || !signature) return false

  const received = Buffer.from(signature.trim().toLowerCase(), 'utf8')

  return secrets.some((secret) => {
    const expected = Buffer.from(
      createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex'),
      'utf8',
    )
    if (expected.length !== received.length) return false
    return timingSafeEqual(expected, received)
  })
}

export function hasWebhookSecret() {
  return Boolean(process.env.APPMAX_WEBHOOK_SECRET)
}
