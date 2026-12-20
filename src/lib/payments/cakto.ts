import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * Cliente da API pública da Cakto.
 *
 * Documentação: https://docs.cakto.com.br
 *
 * Nenhuma função deste módulo pode ser chamada do browser: o client_secret dá
 * acesso total à conta.
 *
 * ---------------------------------------------------------------------------
 * UNIDADE MONETÁRIA — REAIS, NÃO CENTAVOS
 * ---------------------------------------------------------------------------
 * Muita API de pagamento trabalha em centavos. A Cakto é em REAIS, e a
 * documentação é explícita: "Valor final cobrado, em reais, como string
 * decimal" e, para links de pagamento, 'String decimal ("150.00"). Mínimo de
 * R$ 5,00'.
 *
 * O banco guarda `plans.price_cents` em centavos, que é a unidade certa para
 * armazenar dinheiro (inteiro, sem erro de ponto flutuante). A conversão para
 * o formato da Cakto acontece em `toCaktoAmount` e em nenhum outro lugar.
 *
 * Na direção contrária há uma armadilha: a documentação diz que hoje
 * `baseAmount`, `amount`, `fees` e `offer.price` chegam como NÚMERO JSON no
 * webhook, enquanto a API devolve STRING — e menciona que os números passariam
 * a texto decimal. Por isso `centsFromCakto` aceita as duas formas. Confiar em
 * apenas uma faria o valor ser lido errado no dia da virada, em silêncio.
 */

const API = 'https://api.cakto.com.br/public_api'

/** Checkout hospedado. O id na URL é o da OFERTA, não o do produto. */
const CHECKOUT_BASE = 'https://pay.cakto.com.br'

export function isCaktoConfigured() {
  return Boolean(process.env.CAKTO_CLIENT_ID && process.env.CAKTO_CLIENT_SECRET)
}

export function hasWebhookSecret() {
  return Boolean((process.env.CAKTO_WEBHOOK_SECRET ?? '').trim())
}

export class CaktoError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message)
    this.name = 'CaktoError'
  }
}

// ---------------------------------------------------------------------------
// Dinheiro
// ---------------------------------------------------------------------------

/**
 * Centavos (como o banco guarda) para o formato da Cakto: string decimal em
 * reais, sempre com duas casas. 1490 -> "14.90".
 *
 * Único ponto de conversão de saída. Se a Cakto mudar de unidade, muda aqui.
 */
export function toCaktoAmount(cents: number): string {
  if (!Number.isInteger(cents) || cents < 0) {
    throw new CaktoError(`Valor inválido para cobrança: ${cents}`, 500)
  }
  return (cents / 100).toFixed(2)
}

/**
 * Formato da Cakto para centavos. Aceita número (14.9) e string ("14.90"),
 * porque o webhook e a API não concordam entre si e a documentação sinaliza
 * uma mudança de formato.
 *
 * Devolve null quando não dá para ler o valor — o chamador decide o que fazer.
 * Nunca devolve 0 para entrada inválida: 0 é um valor legítimo e mascararia o
 * erro.
 */
export function centsFromCakto(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.round(value * 100)
  }
  if (typeof value === 'string') {
    const limpo = value.trim().replace(/\s/g, '')
    if (!/^-?\d+(\.\d+)?$/.test(limpo)) return null
    const n = Number(limpo)
    if (!Number.isFinite(n)) return null
    return Math.round(n * 100)
  }
  return null
}

// ---------------------------------------------------------------------------
// Autenticação (client_credentials, token de 10h, sem endpoint de renovação)
// ---------------------------------------------------------------------------

let cachedToken: { value: string; expiresAt: number } | null = null

/**
 * Margem antes do vencimento. A documentação diz que "não existe um endpoint
 * para renovação": a única saída é pedir outro token, então é melhor pedir um
 * pouco antes do que descobrir o vencimento no meio de um checkout.
 */
const TOKEN_SKEW_MS = 5 * 60_000

async function accessToken(): Promise<string> {
  const agora = Date.now()
  if (cachedToken && cachedToken.expiresAt - TOKEN_SKEW_MS > agora) {
    return cachedToken.value
  }

  const clientId = process.env.CAKTO_CLIENT_ID
  const clientSecret = process.env.CAKTO_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    throw new CaktoError('Credenciais da Cakto ausentes.', 500)
  }

  const corpo = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
  })

  const resposta = await fetch(`${API}/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: corpo.toString(),
    cache: 'no-store',
  })

  const texto = await resposta.text()
  if (!resposta.ok) {
    cachedToken = null
    throw new CaktoError(
      'Não foi possível autenticar na Cakto.',
      resposta.status,
      texto.slice(0, 500),
    )
  }

  let dados: { access_token?: string; expires_in?: number }
  try {
    dados = JSON.parse(texto)
  } catch {
    throw new CaktoError('Resposta de autenticação ilegível.', 502, texto.slice(0, 200))
  }

  if (!dados.access_token) {
    throw new CaktoError('Resposta de autenticação sem access_token.', 502)
  }

  // expires_in documentado como 36000 (10h). Se vier ausente, assume 1h.
  const vidaMs = (dados.expires_in ?? 3600) * 1000
  cachedToken = { value: dados.access_token, expiresAt: agora + vidaMs }
  return cachedToken.value
}

/** Zera o token em memória. Usado quando a API responde 401. */
function invalidateToken() {
  cachedToken = null
}

async function apiFetch<T>(
  caminho: string,
  init: { method?: string; body?: unknown; idempotencyKey?: string } = {},
  jaTentouDeNovo = false,
): Promise<T> {
  const token = await accessToken()

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
  }
  if (init.body !== undefined) headers['Content-Type'] = 'application/json'
  if (init.idempotencyKey) headers['X-Idempotency-Key'] = init.idempotencyKey

  const resposta = await fetch(`${API}${caminho}`, {
    method: init.method ?? 'GET',
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: 'no-store',
  })

  // Token vencido antes da hora: tenta uma vez com token novo.
  if (resposta.status === 401 && !jaTentouDeNovo) {
    invalidateToken()
    return apiFetch<T>(caminho, init, true)
  }

  const texto = await resposta.text()

  if (!resposta.ok) {
    throw new CaktoError(
      `Cakto respondeu ${resposta.status} em ${caminho}.`,
      resposta.status,
      texto.slice(0, 500),
    )
  }

  if (!texto.trim()) return undefined as T

  try {
    return JSON.parse(texto) as T
  } catch {
    throw new CaktoError(`Resposta ilegível em ${caminho}.`, 502, texto.slice(0, 200))
  }
}

// ---------------------------------------------------------------------------
// Checkout hospedado
// ---------------------------------------------------------------------------

/**
 * Monta a URL do checkout hospedado.
 *
 * O checkout da Cakto NÃO tem campo de metadata. O único parâmetro próprio que
 * volta no webhook é `callback`. É por ele que ligamos o pagamento de volta à
 * família e ao plano — ver `checkout_intents` na migration 0012.
 *
 * O valor passado é um token opaco e aleatório, não o id da família: a URL fica
 * visível para o comprador e para a Cakto, e um id de família ali seria um
 * identificador interno exposto sem necessidade.
 */
export function checkoutUrl(offerId: string, callbackToken: string): string {
  const base = `${CHECKOUT_BASE}/${encodeURIComponent(offerId)}`
  return `${base}?callback=${encodeURIComponent(callbackToken)}`
}

// ---------------------------------------------------------------------------
// Assinaturas
// ---------------------------------------------------------------------------

export interface CaktoSubscription {
  id: string
  status?: string
  [k: string]: unknown
}

export async function getSubscription(id: string): Promise<CaktoSubscription> {
  return apiFetch<CaktoSubscription>(`/subscriptions/${encodeURIComponent(id)}/`)
}

/**
 * Encerra a assinatura e as cobranças futuras.
 *
 * A API pública não suporta trocar valor, periodicidade ou plano de uma
 * assinatura existente ("ainda não é suportado pela API pública"), o que molda
 * a troca de plano: cancela-se a atual e cria-se outra, em vez de alterar.
 */
export async function cancelSubscription(id: string): Promise<void> {
  await apiFetch<unknown>(`/subscriptions/${encodeURIComponent(id)}/cancel/`, {
    method: 'POST',
  })
}

// ---------------------------------------------------------------------------
// Produtos e ofertas (usado pelo script de preparação, não pelo fluxo normal)
// ---------------------------------------------------------------------------

export interface CaktoProduct {
  id: string
  name?: string
  [k: string]: unknown
}

export interface CaktoOffer {
  id: string
  name?: string
  price?: unknown
  [k: string]: unknown
}

/**
 * Cria um produto de assinatura. `salesPage` é obrigatório pela API.
 */
export async function createSubscriptionProduct(input: {
  name: string
  description: string
  priceCents: number
  salesPage: string
}): Promise<CaktoProduct> {
  return apiFetch<CaktoProduct>('/products/', {
    method: 'POST',
    body: {
      name: input.name,
      description: input.description,
      price: toCaktoAmount(input.priceCents),
      type: 'subscription',
      salesPage: input.salesPage,
    },
  })
}

export async function listOffers(params: Record<string, string> = {}): Promise<unknown> {
  const busca = new URLSearchParams(params).toString()
  return apiFetch<unknown>(`/offers/${busca ? `?${busca}` : ''}`)
}

// ---------------------------------------------------------------------------
// Webhook — verificação de origem
// ---------------------------------------------------------------------------

/**
 * Janela de tolerância do timestamp, em segundos.
 *
 * O exemplo de código da Cakto usa 5 minutos. Mantemos o mesmo padrão, mas
 * configurável, por um motivo operacional: o reenvio manual de um evento
 * "reenvia o payload original", e se ele vier com o timestamp original uma
 * janela curta recusaria todo reenvio manual — justamente o recurso de que se
 * precisa quando algo falhou.
 *
 * A janela aqui é defesa em profundidade, não o controle principal contra
 * repetição: quem impede o efeito de um evento repetido é a idempotência em
 * `payment_events`, que roda de qualquer forma.
 */
function toleranceSeconds(): number {
  const bruto = Number(process.env.CAKTO_WEBHOOK_TOLERANCE_SECONDS)
  if (Number.isFinite(bruto) && bruto > 0) return Math.floor(bruto)
  return 5 * 60
}

/**
 * Confere se a entrega veio mesmo da Cakto.
 *
 * HMAC-SHA256 de `{timestamp}.{corpo cru}`, com o segredo do webhook como
 * chave, comparado com o header `X-Cakto-Signature` no formato `v1=<hex>`.
 *
 * Três cuidados que não são óbvios:
 *
 *   1. o corpo tem de ser o texto CRU, antes de qualquer parse. `JSON.parse`
 *      seguido de `JSON.stringify` muda espaços e ordem de chaves e quebra o
 *      HMAC;
 *
 *   2. o payload da Cakto traz um campo `secret` no próprio corpo. Ele NÃO é
 *      usado aqui. Conferir o corpo contra si mesmo não prova nada: qualquer
 *      um que poste um JSON com o campo certo passaria. O que prova origem é o
 *      HMAC com o segredo que só nós e a Cakto conhecemos, guardado em
 *      variável de ambiente;
 *
 *   3. aceita vários segredos separados por vírgula, para rotação sem janela de
 *      recusa — reentregas antigas vêm assinadas com o anterior.
 */
export function verifyWebhookSignature(
  rawBody: string,
  timestamp: string | null,
  signature: string | null,
): { ok: true } | { ok: false; reason: string } {
  const segredos = (process.env.CAKTO_WEBHOOK_SECRET ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  if (segredos.length === 0) return { ok: false, reason: 'segredo não configurado' }
  if (!timestamp) return { ok: false, reason: 'X-Cakto-Timestamp ausente' }
  if (!signature) return { ok: false, reason: 'X-Cakto-Signature ausente' }

  const ts = Number(timestamp.trim())
  if (!Number.isFinite(ts)) return { ok: false, reason: 'timestamp inválido' }

  const agoraSegundos = Math.floor(Date.now() / 1000)
  if (Math.abs(agoraSegundos - ts) > toleranceSeconds()) {
    return { ok: false, reason: 'timestamp fora da janela de tolerância' }
  }

  // Formato `v1=<hex>`. Tolera a ausência do prefixo por robustez, mas o
  // compara byte a byte quando presente.
  const recebidaHex = signature.trim().replace(/^v1=/i, '').toLowerCase()
  if (!/^[0-9a-f]+$/.test(recebidaHex)) {
    return { ok: false, reason: 'assinatura em formato inesperado' }
  }
  const recebida = Buffer.from(recebidaHex, 'utf8')

  const base = `${timestamp.trim()}.${rawBody}`

  const confere = segredos.some((segredo) => {
    const esperada = Buffer.from(
      createHmac('sha256', segredo).update(base, 'utf8').digest('hex'),
      'utf8',
    )
    if (esperada.length !== recebida.length) return false
    return timingSafeEqual(esperada, recebida)
  })

  return confere ? { ok: true } : { ok: false, reason: 'assinatura não confere' }
}
