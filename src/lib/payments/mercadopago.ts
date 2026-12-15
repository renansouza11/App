import 'server-only'

/**
 * Cliente da API de Assinaturas do Mercado Pago (preapproval).
 *
 * Documentação:
 *   https://www.mercadopago.com.br/developers/pt/reference/subscriptions/_preapproval/post
 *
 * Nenhuma função deste módulo deve ser chamada do browser: o access token dá
 * acesso total à conta.
 *
 * MEIOS DE PAGAMENTO — leia antes de prometer PIX ao cliente.
 * Assinatura no Mercado Pago aceita apenas `credit_card`, `debit_card` e
 * `account_money`. Débito não é oferecido no Brasil. O Pix Automático não é
 * oferecido em Assinaturas, e Pix e boleto deixam de ser aceitos como meio de
 * pagamento de assinatura depois de 15/03/2027. Na prática: cartão de crédito,
 * ou saldo em conta para quem entra logado no Mercado Pago.
 *
 * FLUXO ADOTADO — assinatura sem plano, criada como `pending`.
 * Criamos a assinatura sem `card_token_id` e com `status: 'pending'`. A API
 * devolve um `init_point`: a URL de checkout onde o próprio assinante cadastra
 * o cartão. Assim nenhum dado de cartão passa pelo SELAH.
 *
 * Enviar `card_token_id` numa assinatura `pending` sem plano é recusado com
 * 400 ("You can't create a preapproval with payment_method in status
 * pending"), e o vendedor não pode promover uma `pending` a `authorized` por
 * conta própria — a API responde 400 ("You cannot authorize a preapproval,
 * only the payer can"). Quem autoriza é o pagador, no checkout.
 */

const API_URL = process.env.MERCADOPAGO_API_URL || 'https://api.mercadopago.com'

export function isMercadoPagoConfigured() {
  return Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN)
}

function accessToken() {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN
  if (!token) {
    throw new Error('MERCADOPAGO_ACCESS_TOKEN ausente. Configure antes de usar o checkout.')
  }
  return token
}

export class MercadoPagoError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message)
    this.name = 'MercadoPagoError'
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken()}`,
      ...(init.headers ?? {}),
    },
    cache: 'no-store',
  })

  const text = await response.text()
  let body: unknown = null
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      // A API respondeu algo que não é JSON. Preservamos o texto cru no erro.
      if (!response.ok) {
        throw new MercadoPagoError(`Erro ${response.status} na API do Mercado Pago.`, response.status, text)
      }
    }
  }

  if (!response.ok) {
    const problem = body as { message?: string; error?: string; cause?: { description?: string }[] } | null
    const description =
      problem?.cause?.[0]?.description ??
      problem?.message ??
      problem?.error ??
      `Erro ${response.status} na API do Mercado Pago.`
    throw new MercadoPagoError(description, response.status, body)
  }

  return body as T
}

// ---------------------------------------------------------------------------
// Assinaturas (preapproval)
// ---------------------------------------------------------------------------

/**
 * Status possíveis de uma assinatura.
 *
 *   pending    criada sem meio de pagamento; o pagador ainda precisa passar
 *              pelo `init_point`
 *   authorized meio de pagamento válido, cobranças acontecendo
 *   paused     cobranças temporariamente suspensas
 *   cancelled  encerrada — a documentação diz que é irreversível
 */
export type PreapprovalStatus = 'pending' | 'authorized' | 'paused' | 'cancelled'

export interface Preapproval {
  id: string
  status: PreapprovalStatus
  init_point?: string
  payer_id?: number
  payer_email?: string
  external_reference?: string
  reason?: string
  next_payment_date?: string
  date_created?: string
  last_modified?: string
  payment_method_id?: string
  auto_recurring?: {
    frequency?: number
    frequency_type?: string
    transaction_amount?: number
    currency_id?: string
  }
  summarized?: {
    /** green: tudo pago. yellow: cobrança em retentativa. red: cobrança em aberto. */
    semaphore?: 'green' | 'yellow' | 'red' | 'blank'
    charged_quantity?: number
    last_charged_date?: string
  }
}

/** `reason` é limitado a 60 caracteres; acima disso a API responde 400. */
function trimReason(reason: string) {
  return reason.length <= 60 ? reason : `${reason.slice(0, 59)}…`
}

/**
 * Cria a assinatura e devolve o `init_point` para o assinante autorizar.
 *
 * `externalReference` é o que liga o webhook à família no nosso banco. Não
 * coloque dado pessoal aqui: a API recusa conteúdo que pareça dado pessoal ou
 * número de cartão com 400 `invalid_field_content`.
 */
export async function createSubscription(input: {
  payerEmail: string
  reason: string
  amountCents: number
  externalReference: string
  backUrl: string
}): Promise<Preapproval> {
  return request<Preapproval>('/preapproval', {
    method: 'POST',
    body: JSON.stringify({
      reason: trimReason(input.reason),
      external_reference: input.externalReference,
      payer_email: input.payerEmail,
      back_url: input.backUrl,
      status: 'pending',
      auto_recurring: {
        frequency: 1,
        frequency_type: 'months',
        transaction_amount: input.amountCents / 100,
        currency_id: 'BRL',
      },
    }),
  })
}

export async function getSubscription(id: string): Promise<Preapproval> {
  return request<Preapproval>(`/preapproval/${encodeURIComponent(id)}`)
}

/**
 * Cancela a assinatura. A documentação lista `cancelled` como status aceito no
 * PUT e diz que é irreversível, mas não traz exemplo de corpo para cancelamento
 * — confirme no sandbox antes de confiar em produção.
 */
export async function cancelSubscription(id: string): Promise<Preapproval> {
  return request<Preapproval>(`/preapproval/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({ status: 'cancelled' }),
  })
}

// ---------------------------------------------------------------------------
// Cobranças de uma assinatura
// ---------------------------------------------------------------------------

export interface AuthorizedPayment {
  id: number | string
  preapproval_id?: string
  status?: string
  /** `processed` quando a cobrança foi efetivada; `recycling` em retentativa. */
  type?: string
  transaction_amount?: number
  payment?: {
    id?: number | string
    status?: string
    status_detail?: string
  }
  date_created?: string
  last_modified?: string
}

/** Cobrança gerada por uma assinatura, referida nos webhooks `subscription_authorized_payment`. */
export async function getAuthorizedPayment(id: string): Promise<AuthorizedPayment> {
  return request<AuthorizedPayment>(`/authorized_payments/${encodeURIComponent(id)}`)
}

export interface Payment {
  id: number | string
  status?: string
  status_detail?: string
  external_reference?: string
  payment_method_id?: string
  payment_type_id?: string
  transaction_amount?: number
  metadata?: Record<string, unknown>
}

/** Pagamento avulso, referido nos webhooks de tipo `payment`. */
export async function getPayment(id: string): Promise<Payment> {
  return request<Payment>(`/v1/payments/${encodeURIComponent(id)}`)
}
