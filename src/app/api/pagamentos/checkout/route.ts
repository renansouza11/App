import { randomUUID } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { getSessionContext } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import {
  AppmaxError,
  createOrder,
  isAppmaxConfigured,
  payWithCard,
  upsertCustomer,
} from '@/lib/payments/appmax'

export const runtime = 'nodejs'
export const maxDuration = 30

/*
 * Checkout no cartão, com a Appmax.
 *
 * O número do cartão NUNCA chega aqui: o navegador tokeniza com o Appmax JS e
 * nos manda só o token. É o que mantém o SELAH fora do escopo PCI-DSS.
 *
 * O `ip` também vem do Appmax JS, não do nosso header: a documentação diz que
 * "a coleta de IP via Appmax JS é obrigatória para todas as integrações" e que
 * "não existe alternativa via API só para esta etapa".
 *
 * CPF e telefone são pedidos porque a Appmax exige para a cobrança no cartão
 * (`holder_document_number`) e para identificar o cliente — não são guardados
 * no nosso banco e não vão para os metadados do pedido.
 */
const schema = z.object({
  planId: z.enum(['individual', 'family', 'premium']),
  cardToken: z.string().min(8, 'Token do cartão ausente. Recarregue a página e tente de novo.'),
  holderName: z
    .string()
    .trim()
    .min(3, 'Informe o nome como está impresso no cartão.')
    .max(120),
  documentNumber: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .refine((v) => v.length === 11, 'Informe um CPF com 11 dígitos.'),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .refine((v) => v.length >= 10 && v.length <= 11, 'Informe um telefone com DDD.'),
  ip: z.string().trim().min(3, 'Não foi possível validar a sessão de pagamento. Recarregue a página.'),
})

function splitName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) return { firstName: parts[0], lastName: parts[0] }
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') }
}

export async function POST(request: NextRequest) {
  const ctx = await getSessionContext()
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  if (!isAppmaxConfigured()) {
    return NextResponse.json(
      {
        error: 'O provedor de pagamentos ainda não está configurado nesta instalação.',
        code: 'not_configured',
      },
      { status: 503 },
    )
  }

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'Corpo da requisição inválido.' }, { status: 400 })
  }

  const parsed = schema.safeParse(payload)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })
  }

  const input = parsed.data

  const supabase = await createClient()
  const { data: plan } = await supabase
    .from('plans')
    .select('*')
    .eq('id', input.planId)
    .eq('is_active', true)
    .maybeSingle()

  if (!plan) return NextResponse.json({ error: 'Plano indisponível.' }, { status: 400 })
  if (plan.price_cents <= 0) {
    return NextResponse.json({ error: 'Este plano não é cobrado.' }, { status: 400 })
  }
  if (!ctx.profile.family_id) {
    return NextResponse.json({ error: 'Família não encontrada.' }, { status: 400 })
  }
  if (!ctx.email) {
    return NextResponse.json({ error: 'Conta sem e-mail para a cobrança.' }, { status: 400 })
  }

  const familyId = ctx.profile.family_id
  const admin = createAdminClient()

  try {
    const { firstName, lastName } = splitName(ctx.profile.full_name ?? input.holderName)

    const customer = await upsertCustomer({
      firstName,
      lastName,
      email: ctx.email,
      phone: input.phone,
      ip: input.ip,
      documentNumber: input.documentNumber,
    })

    const order = await createOrder({
      customerId: customer.id,
      planId: plan.id,
      planName: plan.name,
      amountCents: plan.price_cents,
      familyId,
      idempotencyKey: randomUUID(),
    })

    /*
     * O pedido vai para o banco ANTES de cobrar. O webhook da Appmax pode
     * chegar em segundos e precisa achar a assinatura pelo id do pedido; se a
     * gravação viesse depois, uma confirmação rápida não teria onde pousar.
     *
     * Em nenhum dos dois caminhos abaixo o acesso é liberado aqui: quem promove
     * a assinatura é o webhook, nunca o retorno desta rota.
     */
    const live = await admin
      .from('subscriptions')
      .select('id, plan_id, status')
      .eq('family_id', familyId)
      .in('status', ['trialing', 'active', 'past_due', 'pending'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (live.error) {
      return NextResponse.json(
        { error: 'Não foi possível conferir sua assinatura atual. Nada foi cobrado.' },
        { status: 502 },
      )
    }

    const current = live.data as { id: string; plan_id: string; status: string } | null
    const isPlanChange =
      current !== null &&
      current.plan_id !== plan.id &&
      (current.status === 'active' || current.status === 'trialing')

    if (isPlanChange) {
      /*
       * TROCA DE PLANO. O índice `subscriptions_one_live_per_family` garante uma
       * assinatura viva por família, então não inserimos uma segunda linha: a
       * troca fica estacionada na própria linha viva.
       *
       * O assinante continua com o acesso do plano atual até a cobrança da troca
       * ser confirmada. Se ela for recusada, o plano antigo simplesmente
       * continua valendo.
       */
      const { error: changeError } = await admin
        .from('subscriptions')
        .update({
          pending_plan_id: plan.id,
          provider_order_id: String(order.id),
          provider_customer_id: String(customer.id),
        })
        .eq('id', current.id)

      if (changeError) {
        return NextResponse.json(
          { error: 'Não foi possível registrar a troca de plano. Nada foi cobrado. Tente novamente.' },
          { status: 500 },
        )
      }
    } else {
      // Assinatura nova. Uma tentativa anterior sem sucesso sai do caminho.
      await admin
        .from('subscriptions')
        .update({ status: 'canceled', canceled_at: new Date().toISOString() })
        .eq('family_id', familyId)
        .in('status', ['pending', 'past_due'])

      const { error: insertError } = await admin.from('subscriptions').insert({
        family_id: familyId,
        user_id: ctx.userId,
        plan_id: plan.id,
        status: 'pending',
        provider: 'appmax',
        provider_customer_id: String(customer.id),
        provider_order_id: String(order.id),
        billing_type: 'CREDIT_CARD',
      })

      if (insertError) {
        /*
         * Não cobramos se não conseguimos registrar. Um pedido criado e não pago
         * fica pendente na Appmax e não gera cobrança — é o lado certo do erro.
         */
        return NextResponse.json(
          { error: 'Não foi possível registrar a assinatura. Nada foi cobrado. Tente novamente.' },
          { status: 500 },
        )
      }
    }

    const payment = await payWithCard({
      orderId: order.id,
      customerId: customer.id,
      cardToken: input.cardToken,
      holderName: input.holderName,
      holderDocumentNumber: input.documentNumber,
      familyId,
      planId: plan.id,
      idempotencyKey: randomUUID(),
    })

    /*
     * `challenge_url` aparece quando o emissor pede 3-D Secure. O resultado
     * dessa autenticação chega por webhook, então mandamos o assinante para o
     * desafio e seguimos esperando a confirmação como em qualquer outro caso.
     */
    if (payment.challenge_url) {
      await admin
        .from('subscriptions')
        .update({ checkout_url: payment.challenge_url })
        .eq('family_id', familyId)
        .eq('provider_order_id', String(order.id))

      return NextResponse.json({
        status: 'challenge',
        challengeUrl: payment.challenge_url,
        message: 'Seu banco pediu uma confirmação extra. Conclua a autenticação para finalizar.',
      })
    }

    return NextResponse.json({
      status: 'pending',
      orderId: String(order.id),
      message:
        'Pagamento enviado. O acesso completo é liberado assim que a Appmax confirmar a cobrança.',
    })
  } catch (error) {
    if (error instanceof AppmaxError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status >= 500 ? 502 : 400 },
      )
    }
    return NextResponse.json(
      { error: 'Não foi possível iniciar o pagamento. Tente novamente.' },
      { status: 500 },
    )
  }
}
