import 'server-only'

/**
 * Cliente da API do Asaas.
 *
 * Documentação: https://docs.asaas.com
 * Use a URL de sandbox (https://api-sandbox.asaas.com/v3) até validar o fluxo
 * completo, inclusive os webhooks.
 *
 * Nenhuma função deste módulo deve ser chamada do browser: a chave de API dá
 * acesso total à conta.
 */

const API_URL = process.env.ASAAS_API_URL || 'https://api-sandbox.asaas.com/v3'

export function isAsaasConfigured() {
  return Boolean(process.env.ASAAS_API_KEY)
}

function apiKey() {
  const key = process.env.ASAAS_API_KEY
  if (!key) throw new Error('ASAAS_API_KEY ausente. Configure antes de usar o checkout.')
  return key
}

export class AsaasError extends Error {
  constructor(message: string, readonly status: number, readonly details?: unknown) {
    super(message)
    this.name = 'AsaasError'
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      access_token: apiKey(),
      'User-Agent': 'SELAH',
      ...(init.headers ?? {}),
    },
    cache: 'no-store',
  })

  const text = await response.text()
  const body = text ? JSON.parse(text) : null

  if (!response.ok) {
    const description = body?.errors?.[0]?.description ?? `Erro ${response.status} na API do Asaas.`
    throw new AsaasError(description, response.status, body)
  }

  return body as T
}

// ---------------------------------------------------------------------------
// Clientes
// ---------------------------------------------------------------------------
export interface AsaasCustomer {
  id: string
  name: string
  email: string
  cpfCnpj?: string
}

export async function findCustomerByEmail(email: string): Promise<AsaasCustomer | null> {
  const result = await request<{ data: AsaasCustomer[] }>(`/customers?email=${encodeURIComponent(email)}&limit=1`)
  return result.data?.[0] ?? null
}

export async function createCustomer(input: {
  name: string
  email: string
  cpfCnpj?: string
  mobilePhone?: string
  externalReference?: string
}): Promise<AsaasCustomer> {
  return request<AsaasCustomer>('/customers', { method: 'POST', body: JSON.stringify(input) })
}

/** Busca por e-mail; cria se não existir. */
export async function ensureCustomer(input: {
  name: string
  email: string
  cpfCnpj?: string
  externalReference?: string
}): Promise<AsaasCustomer> {
  const existing = await findCustomerByEmail(input.email)
  if (existing) return existing
  return createCustomer(input)
}

// ---------------------------------------------------------------------------
// Assinaturas
// ---------------------------------------------------------------------------
export type AsaasBillingType = 'PIX' | 'CREDIT_CARD' | 'BOLETO' | 'UNDEFINED'

export interface AsaasSubscription {
  id: string
  customer: string
  value: number
  cycle: string
  status: string
  nextDueDate: string
  billingType: AsaasBillingType
  externalReference?: string
}

export async function createSubscription(input: {
  customerId: string
  value: number
  billingType: AsaasBillingType
  nextDueDate: string
  description: string
  externalReference: string
}): Promise<AsaasSubscription> {
  return request<AsaasSubscription>('/subscriptions', {
    method: 'POST',
    body: JSON.stringify({
      customer: input.customerId,
      billingType: input.billingType,
      value: input.value,
      nextDueDate: input.nextDueDate,
      cycle: 'MONTHLY',
      description: input.description,
      externalReference: input.externalReference,
    }),
  })
}

export async function getSubscription(id: string): Promise<AsaasSubscription> {
  return request<AsaasSubscription>(`/subscriptions/${id}`)
}

export async function cancelSubscription(id: string): Promise<{ deleted: boolean; id: string }> {
  return request<{ deleted: boolean; id: string }>(`/subscriptions/${id}`, { method: 'DELETE' })
}

export interface AsaasPayment {
  id: string
  subscription?: string
  customer: string
  value: number
  status: string
  dueDate: string
  invoiceUrl: string
  billingType: AsaasBillingType
  externalReference?: string
}

/** Cobranças de uma assinatura — a primeira traz a URL de pagamento. */
export async function listSubscriptionPayments(subscriptionId: string): Promise<AsaasPayment[]> {
  const result = await request<{ data: AsaasPayment[] }>(`/subscriptions/${subscriptionId}/payments?limit=10`)
  return result.data ?? []
}

export async function getPayment(id: string): Promise<AsaasPayment> {
  return request<AsaasPayment>(`/payments/${id}`)
}

/** Primeiro vencimento: hoje + `days`, no formato exigido pela API. */
export function nextDueDate(days = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}
